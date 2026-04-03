import type { OrgStructure, MemoryScope } from "./types.js";

/**
 * Resolve an agent's memory scope based on their org position.
 * Workers get read access up the hierarchy; C-Suite reads everything.
 */
export function resolveMemoryScope(
  agentId: string,
  org: OrgStructure,
  companyMemoryBase: string
): MemoryScope {
  const companyName = org.company.name.toLowerCase().replace(/\s+/g, "-");
  const companyBase = `${companyMemoryBase}/companies/${companyName}`;

  // Check C-Suite (CEO)
  if (org.company.ceoAgentId === agentId) {
    return {
      level: "csuite",
      writePath: `${companyBase}/csuite/`,
      readPaths: [companyBase + "/"],
      orgPath: "csuite",
    };
  }

  // Walk org tree to find agent
  for (const div of org.divisions) {
    if (div.vpAgentId === agentId) {
      const divPath = `divisions/${div.id}`;
      return {
        level: "division",
        writePath: `${companyBase}/${divPath}/`,
        readPaths: [
          `${companyBase}/${divPath}/`,
          `${companyBase}/shared/`,
          `${companyBase}/`,
        ],
        orgPath: divPath,
      };
    }

    for (const dept of div.departments) {
      if (dept.headAgentId === agentId) {
        const deptPath = `divisions/${div.id}/departments/${dept.id}`;
        return {
          level: "department",
          writePath: `${companyBase}/${deptPath}/`,
          readPaths: [
            `${companyBase}/${deptPath}/`,
            `${companyBase}/divisions/${div.id}/`,
            `${companyBase}/shared/`,
          ],
          orgPath: deptPath,
        };
      }

      for (const worker of dept.workers) {
        if (worker.agentId === agentId) {
          const workerPath = `divisions/${div.id}/departments/${dept.id}`;
          return {
            level: "worker",
            writePath: `${companyBase}/${workerPath}/projects/`,
            readPaths: [
              `${companyBase}/${workerPath}/`,
              `${companyBase}/divisions/${div.id}/`,
              `${companyBase}/shared/`,
            ],
            orgPath: workerPath,
          };
        }
      }
    }
  }

  // Agent not in org — global scope (backward compat)
  return {
    level: "global",
    writePath: companyBase + "/",
    readPaths: [companyBase + "/"],
    orgPath: "",
  };
}
