# Org Command — `/org`

Use this skill when invoked with `/org` or asked to show the company org chart.

## What This Does

Fetches and displays the current Clawffice company org structure in a readable format.

## Steps

1. Call `clawffice_org_get` tool
2. If `configured: false` → respond: "No company configured yet. Run the Company Creator wizard in the Clawffice app to get started."
3. If `configured: true` → format and display the org tree:

```
🏢 {company.name}
{company.tagline}

📊 Divisions:
  📁 {division.name}
    👥 {department.name}
      - {worker.title}: {worker.agentId}
```

4. If divisions array is empty → note: "No divisions yet. Use the org chart tab to add divisions."

## Sub-commands

- `/org add-division <name>` → Use `clawffice_org_set` to add a division
- `/org set-mood <agentId> <mood>` → Use `clawffice_agent_set_mood`
- `/org my-scope` → Use `clawffice_memory_scope` with the current session's agent ID
