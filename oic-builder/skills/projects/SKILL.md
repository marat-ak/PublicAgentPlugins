---
name: projects
description: Use when working with OIC PROJECTS, the grouping — listing projects ("which projects are there", "what is in project X", "which project holds Y"), creating a new project (oic_create_project), who may work in a project — owners, editors, viewers, monitors (oic_get_project_access, oic_update_project_access — "give Anna access to project X", "who can edit this project"), the integrations and lookups of a project or of the standalone scope, letting OTHER projects call an integration of a project — sharing it (oic_set_integration_sharing — "call it from project Y", "make it available to other projects"), copying existing integrations INTO a project (oic_copy_integrations_to_project — by reference, same code/version — "add it to the project", "copy these into project X"), DEPLOYMENTS — ONE archive (.car) for several integrations of a project: creating a new deployment that holds them (oic_create_deployment), changing the integrations of an existing deployment (oic_update_deployment) and exporting a deployment as one file for the user (oic_export_deployment) — "create a deployment with all the active integrations of project X", "one deployment file with these integrations", "add this integration to the deployment", "export the project", "give me a single .car to deploy", and a project's own connections (pointer to the connection copy/import tools).
---

# Projects (grouping integrations under an OIC project)

OIC **projects** are a management grouping; project-scoped integrations live under `…/projects/{projectId}/…`.

## Discover
- Catalog first: `oic_catalog_search` restricted to projects (or searching inside one project) answers
  "which project holds …" without a live call — check the catalog's age with `oic_catalog_status`; the live
  list below when it is empty/stale.
- `oic_list_projects` — every project (paged to the end). The project id is what every project-scoped call
  takes.
- `oic_list_integrations` — in the pinned search scope (one project, standalone, or both, every item named
  with its project; none = standalone). Its search is OIC's own server-side search (case-insensitive
  substring of name, code, description AND keywords — not a regex; alternatives go in separate terms);
  check code/name before trusting a hit. Its status / style / last-updated-by filters are OIC's own
  server-side filters too — use them for "the ACTIVATED ones", "the scheduled ones" instead of listing
  everything and sorting by hand. A truncated answer means a search stopped at its limit — the list
  is incomplete. The scope — and every later project — is the user's pinned choice (instructions.md
  §Integration scope).
- Style and pattern on a row are Oracle's own words — report them as Oracle gives them. Neither names the
  trigger's adapter: never call an integration "REST-triggered" (or SOAP, …) from its style or pattern.
- One integration's endpoint URL (endPointURI) and its endpoints come from `oic_get_integration` — not
  from `oic_raw_api`.
- Lookups (DVMs): `oic_list_lookups` takes the same search scope; the tools on ONE lookup
  (`oic_get_lookup`, `oic_create_lookup`, `oic_update_lookup`, `oic_delete_lookup`, `oic_clone_lookup`,
  `oic_lookup_usage`, `oic_export_lookup`, `oic_import_lookup`) act on a project's lookups when given the
  project, on the top-level lookups without it.

## Create a project — `oic_create_project`
Only on the user's request; its name and identifier are the user's — missing → ASK. **Who can work in it is
the user's decision:** open (anyone can edit, view and monitor what is in it, within their own service role)
or restricted (people and groups are given access afterwards). Said already → pass it. Not said → leave it
out: the tool itself asks the user — never pre-ask it, never choose for them. The result says what access
the project really has.

## Who may work in a project — `oic_get_project_access`, `oic_update_project_access`
Four roles: administrators (the owners — everything, incl. changing the access), editors, viewers, monitors
(the runs, not the design). Each holds users and groups, or is open to everyone.
- **Change only on the user's request, and name only what changes** — the tool keeps everybody else.
- **People are found by name in Oracle.** When a name does not lead to exactly one user or group, the tool
  answers with candidates: show them, the user chooses. Never pick one yourself, never make up an id.
- The tool itself asks the user to confirm, and warns when no owner is left or the user may lose their own
  right to change the access — never pre-ask it, never repeat it; a decline = nothing changed.
- Only an owner or a ServiceAdministrator can change the access. A role never gives more than the person's
  own service role allows.

## Let other projects call an integration — `oic_set_integration_sharing`
An integration in a project can be called by the integrations of its own project only, until it is shared.
Shared = every other project can call it (OIC has no choice of projects), through a Local Integration step
that needs NO connection of its own: prefer this to a REST connection back to the same instance.
- **Is it shared already?** The integration's own record says so, and a project's list marks the shared ones.
- **Only on the user's request**, for the version that is to be called. A standalone integration needs no
  sharing: every project can call it. The reverse does not work: a standalone integration cannot call one
  inside a project.
- **An active version** has to be deactivated for the change. The tool does it all — deactivate, change,
  activate again as it was — after asking the user once; never pre-ask it and never deactivate it yourself.
  Its callers fail meanwhile, and a running schedule is stopped and stays stopped: remind the user to start
  it in OIC.
- **Not done is not done.** When a step failed, tell the user which one, what Oracle said, and how the
  integration stands now — first of all when it is INACTIVE.
- It can be called only while it is active; activating one that was not is the user's decision (activation
  skill).
- **Stop sharing** can break callers in other projects, and OIC does not list them: the tool itself asks the
  user — never pre-ask it.
- Then add the call in the other project: adapter-invokes skill, Local Integration — the target's project,
  then the integration.

## Copy existing integrations INTO a project — `oic_copy_integrations_to_project`
The designer's "Add to project" = `POST /projects/{projectId}/integrations/copy`.
- **Copy BY REFERENCE — no export/import.** The source standalone integrations are UNTOUCHED (an ACTIVATED
  source stays activated and running); the project gets independent **CONFIGURED** copies (not activated).
- The target is the project; the source is standalone (globally available) integrations or another
  project's.
- The tool copies ONE integration per call by default and reports each: copied / already in the project
  (safe to re-run — idempotent-ish) / an error with its body. All-or-nothing in a single call exists —
  avoid it unless you want exactly that.
- Typical flow: `oic_list_integrations` in the SOURCE scope (standalone or its project), filtered by OIC
  (e.g. status ACTIVATED) → `oic_copy_integrations_to_project` with that list → confirm with
  `oic_list_integrations` in the target project.
- NOT a move and NOT a clone: the copy keeps the same code/version, now under the project (a new version, or
  a copy under a new code/name, is `oic_clone_integration` — the new-integration skill). If a same-code integration already
  exists in the project you get 409 (no overwrite).
- **Connections follow the project.** A project integration uses only its own project's connections, or
  connections shared from another project — never the global (standalone) ones. The copy behaves like an
  import: each connection the integration needs that the project lacks is created in the project WITHOUT
  its values: the credentials, and the address and other properties too.
- **After a copy — finish the connections it created.** The copy's result names them, what each one lacks
  and where its values can be copied from. For each: update it as a copy of that source right away
  (discovery skill §Starting from another connection). The tool shows the user the values and asks; do not
  ask first. Only then the credentials page, for what is still missing — a connection without its address
  is not finished by a password.
- **A connection the project already held is not new.** The result lists those apart. It may be configured
  differently on purpose: never propose to overwrite it with the source's values. If it is not configured,
  say so and let the user decide.
- Tell the user about every connection that is still incomplete, and do not activate before all are
  configured and tested.

## Deployments: ONE archive for several integrations — `oic_create_deployment`, `oic_update_deployment`, `oic_export_deployment`
A deployment is a named set of integration versions of ONE project, and it is what a project is exported
by: there is no export of a whole project — ONE `.car` holding several integrations IS the export of a
deployment that holds them.
- **"One deployment file with all / these integrations"** (to deploy elsewhere, to hand over, to keep) =
  create the deployment, export it, present the file: `oic_create_deployment` → `oic_export_deployment` →
  `ui_present_file`. A single file for several integrations is always possible this way — never say it is
  not, and never hand over one archive per integration in its place (`oic_load_iar` takes ONE integration:
  it is for reading, comparing and copying that one, not for a release file).
- **A deployment that already exists** (the user made it in the designer, or an earlier turn did) is
  exported as it is — no new one is created for it.
- **Only on the user's request.** The create is a MUTATION (a new deployment in that project) and so is
  the update; the export changes nothing on the tenant. The create and the export do not ask the user
  themselves; the update does (below).
- **A new deployment's name, identifier and integrations are the user's.** Whatever the request leaves
  open → ASK (AskUserQuestion); never invent a name or an identifier. For "all the active ones" list the
  project with OIC's own status filter (`oic_list_integrations`) and put in exactly those versions — say
  which ones.
- **Integrations of that project only**, each by its exact code and version: the create and the update
  check every one against the project's own list before they write, and refuse the whole call when one is
  not there.
- **The create makes NEW deployments only** — an identifier that is taken is refused. No tool deletes a
  deployment — say so.
- **Changing the integrations of an EXISTING deployment** ("add X to deployment D", "take Y out of it",
  "make D hold these") = `oic_update_deployment` with the FULL list the deployment should hold afterwards —
  never only the ones to add. What a deployment holds NOW is not readable from it: when you do not know
  it, export the deployment first and take the integrations found in its archive. It keeps its name (no
  rename). The tool itself asks the user to confirm before it writes — never pre-ask that question, never
  repeat it; a decline = nothing changed. One thing to tell the user BEFORE calling, when they say the
  deployment also holds agents, robots, processes, decisions or B2B trading partners: the update sends
  those as empty lists, and what that does to them is not known.
- **Results.** Created / accepted = Oracle accepted the deployment with the list that was sent — sent and
  accepted, not verified (Oracle never lists a deployment's integrations back); after an update, never
  say the list was replaced — whether an integration left out of the list is gone is not known from
  Oracle's answer. The EXPORT is the read-back: it lists the integrations found in the archive — after a
  create or an update, compare them with what was meant to be in it and tell the user any difference. A
  create or an update that Oracle refuses changed nothing: report Oracle's answer as it is and do not try
  another way.
- **The file** never comes to you — the export answers with its file id and name, and the user sees it
  only when you present it. Putting an archive INTO an instance is a separate step with its own rules (the
  import-integration skill).
- **What is inside a deployment file** (the one just exported, or one the user uploaded) =
  `oic_inspect_archive` with its file id: the deployment it is the archive of and the list that
  deployment was saved with, every integration, connection, lookup and event type in it, each with its
  path. To read or compare ONE of its integrations, load that one — `oic_load_iar` with the file id and
  the integration's code.

## Connections in a project
To give a project its own copy of a connection, create it in the project starting from the standalone one
(or another project's) — or, when the project already holds that connection, update it from that source —
or import an uploaded export with `oic_import_connections`: all in the **discovery** skill (§Starting from
another connection, §Exporting and importing connections). An id may exist in a project and standalone at once.

## Related (Oracle REST, not yet wrapped as tools)
- Clone a whole project: `POST /projects/{id}/clone`.
