// clawffice-core plugin entry point
// Registers agent tools for org structure, agent metadata, and memory scoping.
// Uses definePluginEntry (tool plugin) — gateway RPC methods are future work pending SDK confirmation.

import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { Type } from "@sinclair/typebox";
import { OrgStore } from "./org-store.js";
import { AgentMetaStore } from "./agent-meta.js";
import { resolveMemoryScope } from "./memory-scope.js";

export default definePluginEntry({
  id: "clawffice-core",
  name: "Clawffice Core",
  description: "Corporate simulation layer — org structure, agent cosmetics, memory scoping",

  register(api) {
    // Lazy-init stores when stateDir is available
    let orgStore: OrgStore | null = null;
    let agentMetaStore: AgentMetaStore | null = null;

    function getStores(stateDir: string): { org: OrgStore; meta: AgentMetaStore } {
      if (!orgStore) orgStore = new OrgStore(stateDir);
      if (!agentMetaStore) agentMetaStore = new AgentMetaStore(stateDir);
      return { org: orgStore, meta: agentMetaStore };
    }

    // -------------------------------------------------------------------
    // Tool: clawffice_org_get
    // Returns the full org structure (or null if not configured yet)
    // -------------------------------------------------------------------
    api.registerTool({
      name: "clawffice_org_get",
      description:
        "Get the Clawffice company org structure. Returns company info, divisions, departments, and workers. Returns null if the company hasn't been configured yet.",
      parameters: Type.Object({}),
      async execute(_id, _params, opts) {
        const { org } = getStores(opts.stateDir);
        const data = org.get();
        if (!data) {
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify({ configured: false, org: null }),
              },
            ],
          };
        }
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ configured: true, org: data }),
            },
          ],
        };
      },
    });

    // -------------------------------------------------------------------
    // Tool: clawffice_org_set
    // Set or update the company org structure
    // -------------------------------------------------------------------
    api.registerTool({
      name: "clawffice_org_set",
      description: "Set the Clawffice company org structure. Creates or replaces the current org.",
      parameters: Type.Object({
        org: Type.Object({
          company: Type.Object({
            name: Type.String(),
            tagline: Type.Optional(Type.String()),
            themeColor: Type.Optional(Type.String()),
            ceoAgentId: Type.Optional(Type.String()),
            createdAt: Type.Optional(Type.Number()),
          }),
          divisions: Type.Array(Type.Any()),
        }),
      }),
      async execute(_id, params, opts) {
        const { org } = getStores(opts.stateDir);
        const data = {
          ...params.org,
          company: {
            ...params.org.company,
            createdAt: params.org.company.createdAt ?? Date.now(),
          },
        };
        org.set(data);
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ ok: true }) }],
        };
      },
    });

    // -------------------------------------------------------------------
    // Tool: clawffice_org_from_template
    // Initialize org from a named template
    // -------------------------------------------------------------------
    api.registerTool({
      name: "clawffice_org_from_template",
      description:
        "Initialize the Clawffice org from a starter template. Templates: just_me, solo_dev, small_agency, research_lab, custom.",
      parameters: Type.Object({
        template: Type.String({ description: "Template name: just_me | solo_dev | small_agency | research_lab | custom" }),
        companyName: Type.String(),
        tagline: Type.Optional(Type.String()),
        themeColor: Type.Optional(Type.String()),
      }),
      async execute(_id, params, opts) {
        const { org } = getStores(opts.stateDir);
        const result = org.createFromTemplate(
          params.template,
          params.companyName,
          params.tagline,
          params.themeColor
        );
        return {
          content: [
            { type: "text" as const, text: JSON.stringify({ ok: true, org: result }) },
          ],
        };
      },
    });

    // -------------------------------------------------------------------
    // Tool: clawffice_agent_get_metadata
    // -------------------------------------------------------------------
    api.registerTool({
      name: "clawffice_agent_get_metadata",
      description: "Get Clawffice metadata for an agent (avatar, mood, title, org position, cosmetics).",
      parameters: Type.Object({
        agentId: Type.String(),
      }),
      async execute(_id, params, opts) {
        const { meta } = getStores(opts.stateDir);
        const data = meta.get(params.agentId);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(data) }],
        };
      },
    });

    // -------------------------------------------------------------------
    // Tool: clawffice_agent_set_mood
    // -------------------------------------------------------------------
    api.registerTool({
      name: "clawffice_agent_set_mood",
      description: "Set an agent's current mood. Valid moods: focused, creative, stressed, happy, caffeinated, idle.",
      parameters: Type.Object({
        agentId: Type.String(),
        mood: Type.String({ description: "focused | creative | stressed | happy | caffeinated | idle" }),
      }),
      async execute(_id, params, opts) {
        const { meta } = getStores(opts.stateDir);
        const validMoods = ["focused", "creative", "stressed", "happy", "caffeinated", "idle"];
        if (!validMoods.includes(params.mood)) {
          return {
            content: [{ type: "text" as const, text: JSON.stringify({ ok: false, error: `Invalid mood. Valid moods: ${validMoods.join(", ")}` }) }],
          };
        }
        const updated = meta.setMood(params.agentId, params.mood as any);
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ ok: true, meta: updated }) }],
        };
      },
    });

    // -------------------------------------------------------------------
    // Tool: clawffice_memory_scope
    // Resolve memory scope for an agent based on org position
    // -------------------------------------------------------------------
    api.registerTool({
      name: "clawffice_memory_scope",
      description: "Resolve the memory scope (read/write paths) for an agent based on their org position.",
      parameters: Type.Object({
        agentId: Type.String(),
        memoryBase: Type.Optional(Type.String({ description: "Base memory directory path (default: memory)" })),
      }),
      async execute(_id, params, opts) {
        const { org } = getStores(opts.stateDir);
        const orgData = org.get();
        if (!orgData) {
          return {
            content: [{ type: "text" as const, text: JSON.stringify({ error: "No org configured" }) }],
          };
        }
        const scope = resolveMemoryScope(
          params.agentId,
          orgData,
          params.memoryBase ?? "memory"
        );
        return {
          content: [{ type: "text" as const, text: JSON.stringify(scope) }],
        };
      },
    });
  },
});
