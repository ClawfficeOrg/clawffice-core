import * as fs from "fs";
import * as path from "path";
import type { AgentMeta } from "./types.js";

export class AgentMetaStore {
  private agentsDir: string;

  constructor(stateDir: string) {
    this.agentsDir = path.join(stateDir, "clawffice", "agents");
    if (!fs.existsSync(this.agentsDir)) {
      fs.mkdirSync(this.agentsDir, { recursive: true });
    }
  }

  get(agentId: string): AgentMeta | null {
    const filePath = this._agentPath(agentId);
    if (!fs.existsSync(filePath)) return null;
    try {
      const raw = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(raw) as AgentMeta;
    } catch {
      return null;
    }
  }

  set(agentId: string, meta: Partial<AgentMeta>): AgentMeta {
    const existing = this.get(agentId) ?? this._defaultMeta(agentId);
    const updated: AgentMeta = { ...existing, ...meta, agentId };
    fs.writeFileSync(this._agentPath(agentId), JSON.stringify(updated, null, 2), "utf-8");
    return updated;
  }

  setMood(agentId: string, mood: AgentMeta["mood"]): AgentMeta {
    return this.set(agentId, { mood });
  }

  list(orgPathPrefix?: string): AgentMeta[] {
    const files = fs.readdirSync(this.agentsDir).filter((f) => f.endsWith(".json"));
    const agents: AgentMeta[] = [];
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(this.agentsDir, file), "utf-8");
        const meta = JSON.parse(raw) as AgentMeta;
        if (!orgPathPrefix || meta.orgPath.startsWith(orgPathPrefix)) {
          agents.push(meta);
        }
      } catch {
        // skip bad files
      }
    }
    return agents;
  }

  private _agentPath(agentId: string): string {
    // Sanitize agentId for filesystem use
    const safe = agentId.replace(/[^a-zA-Z0-9_-]/g, "_");
    return path.join(this.agentsDir, `${safe}.json`);
  }

  private _defaultMeta(agentId: string): AgentMeta {
    return {
      agentId,
      avatar: "default",
      mood: "idle",
      cosmetics: {},
      orgPath: "",
      title: "Agent",
    };
  }
}
