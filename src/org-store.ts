import * as fs from "fs";
import * as path from "path";
import type { OrgStructure, Division, Department, Worker } from "./types.js";

export class OrgStore {
  private orgPath: string;

  constructor(stateDir: string) {
    const clawfficeDir = path.join(stateDir, "clawffice");
    if (!fs.existsSync(clawfficeDir)) {
      fs.mkdirSync(clawfficeDir, { recursive: true });
    }
    this.orgPath = path.join(clawfficeDir, "org.json");
  }

  load(): OrgStructure | null {
    if (!fs.existsSync(this.orgPath)) return null;
    try {
      const raw = fs.readFileSync(this.orgPath, "utf-8");
      return JSON.parse(raw) as OrgStructure;
    } catch {
      return null;
    }
  }

  save(org: OrgStructure): void {
    fs.writeFileSync(this.orgPath, JSON.stringify(org, null, 2), "utf-8");
  }

  get(): OrgStructure | null {
    return this.load();
  }

  set(org: OrgStructure): void {
    this.save(org);
  }

  addDivision(name: string, vpAgentId?: string): Division {
    const org = this.load() ?? this._emptyOrg();
    const division: Division = {
      id: `div_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      vpAgentId,
      departments: [],
    };
    org.divisions.push(division);
    this.save(org);
    return division;
  }

  removeDivision(divisionId: string): boolean {
    const org = this.load();
    if (!org) return false;
    const before = org.divisions.length;
    org.divisions = org.divisions.filter((d) => d.id !== divisionId);
    if (org.divisions.length === before) return false;
    this.save(org);
    return true;
  }

  addDepartment(
    divisionId: string,
    name: string,
    headAgentId?: string
  ): Department | null {
    const org = this.load();
    if (!org) return null;
    const division = org.divisions.find((d) => d.id === divisionId);
    if (!division) return null;
    const dept: Department = {
      id: `dept_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      headAgentId,
      workers: [],
    };
    division.departments.push(dept);
    this.save(org);
    return dept;
  }

  assignWorker(
    divisionId: string,
    deptId: string,
    agentId: string,
    title: string,
    specialty?: string
  ): boolean {
    const org = this.load();
    if (!org) return false;
    const division = org.divisions.find((d) => d.id === divisionId);
    if (!division) return false;
    const dept = division.departments.find((d) => d.id === deptId);
    if (!dept) return false;
    // Remove from any existing assignment first
    this._removeWorkerFromOrg(org, agentId);
    const worker: Worker = { agentId, title, specialty };
    dept.workers.push(worker);
    this.save(org);
    return true;
  }

  removeWorker(agentId: string): boolean {
    const org = this.load();
    if (!org) return false;
    const removed = this._removeWorkerFromOrg(org, agentId);
    if (removed) this.save(org);
    return removed;
  }

  private _removeWorkerFromOrg(org: OrgStructure, agentId: string): boolean {
    let removed = false;
    for (const div of org.divisions) {
      for (const dept of div.departments) {
        const before = dept.workers.length;
        dept.workers = dept.workers.filter((w) => w.agentId !== agentId);
        if (dept.workers.length < before) removed = true;
      }
    }
    return removed;
  }

  createFromTemplate(
    template: string,
    companyName: string,
    tagline?: string,
    themeColor?: string
  ): OrgStructure {
    const company = {
      name: companyName,
      tagline,
      themeColor: themeColor ?? "#4CAF50",
      createdAt: Date.now(),
    };

    let divisions: Division[] = [];

    switch (template) {
      case "just_me":
        divisions = [
          {
            id: "div_operations",
            name: "Operations",
            departments: [
              { id: "dept_personal", name: "Personal", workers: [] },
            ],
          },
        ];
        break;
      case "solo_dev":
        divisions = [
          {
            id: "div_engineering",
            name: "Engineering",
            departments: [
              { id: "dept_development", name: "Development", workers: [] },
            ],
          },
        ];
        break;
      case "small_agency":
        divisions = [
          {
            id: "div_engineering",
            name: "Engineering",
            departments: [
              { id: "dept_development", name: "Development", workers: [] },
            ],
          },
          {
            id: "div_client_services",
            name: "Client Services",
            departments: [
              { id: "dept_delivery", name: "Delivery", workers: [] },
            ],
          },
        ];
        break;
      case "research_lab":
        divisions = [
          {
            id: "div_research",
            name: "Research",
            departments: [
              { id: "dept_analysis", name: "Analysis", workers: [] },
            ],
          },
          {
            id: "div_writing",
            name: "Writing",
            departments: [
              { id: "dept_content", name: "Content", workers: [] },
            ],
          },
        ];
        break;
      case "custom":
      default:
        divisions = [];
        break;
    }

    const org: OrgStructure = { company, divisions };
    this.save(org);
    return org;
  }

  private _emptyOrg(): OrgStructure {
    return {
      company: { name: "My Company", createdAt: Date.now() },
      divisions: [],
    };
  }
}
