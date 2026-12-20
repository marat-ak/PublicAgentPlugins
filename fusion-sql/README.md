# fusion-sql plugin

Oracle **Fusion Cloud** (ERP/HCM/SCM) SQL and **BI Publisher** reporting for Claude Code / the
Claude Agent SDK. The agent works on the user's Fusion pod itself and does not only hand back SQL
text:
- creates new BI Publisher data models and reports, and modifies existing ones given their catalog
  path: dataset SQL, columns and groups, parameters, layouts;
- tests them on the pod and saves them into their catalog folders;
- runs reports and read-only SQL on the pod and returns the output;
- reads and compares existing reports and data models;
- writes and reviews SQL for Oracle Fusion tables.

Pairs with the **fusion-schema MCP server** (Fusion tables, columns, joins and existing report
queries) and the **fusion-pod MCP server** (the pod: its catalog, running reports and SQL, data
model and report files).

## What it provides
- **`instructions.md`** — the agent's behavior (SQL and BI Publisher work, and when each skill is
  loaded). The engine splices `instructions.md` into the system prompt each turn, so editing it
  changes behavior on the next turn (`git pull`, no rebuild).
- **`hooks/`** — PreToolUse hooks (skill routing record + authoring skill gate) and the PreCompact
  hook that preserves key facts across compaction.
- **`skills/`** — one skill per kind of work: `fusion-sql-review` (writing and reviewing SQL),
  `data-access-security` (SQL limited to the data each user may see), `datamodel-authoring` (data
  models), `report-authoring` (report layouts), `using-templates` (ready-made layouts) and
  `rendering-and-running` (rendering, running and saving on the pod).

## Use in your own Claude Code
```
/plugin marketplace add https://github.com/marat-ak/PublicAgentPlugins.git
/plugin install fusion-sql@public-agent-plugins
```

## Use in the Fusion SQL agent (container)
The `fusion-agent` container clones this public repo (no auth) and loads `fusion-sql` via the SDK
`plugins` + `settingSources` options. See the fusion-agent README.

## Customize
Edit `instructions.md` (behavior) or add skills under `skills/`. Commit + push; the agent picks up
changes on its next `git pull`.
