# PublicAgentPlugins

Public Claude Code plugin **marketplace** by gnimsys (Marat Akselrod).

Marketplace name: **`public-agent-plugins`**

## Add this marketplace
```
/plugin marketplace add https://github.com/marat-ak/PublicAgentPlugins.git
```

## Plugins
| Plugin | Description |
|---|---|
| **fusion-sql** | Oracle Fusion Cloud (ERP/HCM/SCM) SQL and BI Publisher reporting — creates, modifies, tests and saves data models and reports on the user's Fusion pod, runs reports and read-only SQL, reads and compares existing reports and data models, writes and reviews SQL for Oracle Fusion tables. |
| **oic-builder** | Oracle Integration Cloud (OIC) design-time builder — works exclusively through the oic MCP tools: adapter endpoints via the generic wizard, XSLT maps under the namespace law, structural nodes, with a hard no-memory rule and fresh-verify discipline. |
| **fusion-ai-builder** | Oracle Fusion AI Agent Studio design-time builder — works exclusively through the fai MCP tools: workflows, agentic apps and their dependencies, with Oracle's vendored `aistudio` skill as the format authority and `fai_validate` as the truth; never publishes. |

```
/plugin install fusion-sql@public-agent-plugins
/plugin install oic-builder@public-agent-plugins
/plugin install fusion-ai-builder@public-agent-plugins
```

## Layout
```
.claude-plugin/marketplace.json   marketplace manifest
fusion-sql/                        the plugin (instructions.md spliced into the system prompt by the engine, hooks, skills)
oic-builder/                       the plugin (instructions.md spliced into the system prompt by the engine, PreCompact hook, skills)
fusion-ai-builder/                 the plugin (instructions.md spliced into the system prompt by the engine, PreCompact hook, skills;
                                   skills/aistudio/ = Oracle's aistudio skill, vendored verbatim under UPL 1.0 — its LICENSE.txt inside)
```
