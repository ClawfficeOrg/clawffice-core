// TypeScript types for the Clawffice company system

export interface Company {
  name: string;
  tagline?: string;
  themeColor?: string;
  ceoAgentId?: string;
  createdAt: number;
}

export interface Division {
  id: string;
  name: string;
  vpAgentId?: string;
  departments: Department[];
}

export interface Department {
  id: string;
  name: string;
  headAgentId?: string;
  workers: Worker[];
}

export interface Worker {
  agentId: string;
  title: string;
  specialty?: string;
}

export interface OrgStructure {
  company: Company;
  divisions: Division[];
}

export interface AgentMeta {
  agentId: string;
  avatar: string;
  mood: "focused" | "creative" | "stressed" | "happy" | "caffeinated" | "idle";
  cosmetics: {
    deskStyle?: string;
    outfit?: string;
    badge?: string;
  };
  personality?: string;
  specialty?: string;
  orgPath: string;
  title: string;
}

export interface MemoryScope {
  level: "worker" | "department" | "division" | "csuite" | "global";
  writePath: string;
  readPaths: string[];
  orgPath: string;
}

export type OrgTemplate =
  | "just_me"
  | "solo_dev"
  | "small_agency"
  | "research_lab"
  | "custom";
