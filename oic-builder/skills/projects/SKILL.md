---
name: projects
description: Use when working with OIC PROJECTS, the grouping — listing projects ("which projects are there", "what is in project X", "which project holds Y"), the integrations and lookups of a project or of the standalone scope, copying existing integrations INTO a project (oic_copy_integrations_to_project — by reference, same code/version — "add it to the project", "copy these into project X"), and a project's own connections (pointer to the connection copy/import tools).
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
  import: each connection the integration needs that the project lacks is created in the project with EMPTY
  credentials (its properties may be empty too).
- **After a copy:** list the project's connections (`oic_find_connections` in that project's scope), tell
  the user which ones need configuring, and do not activate before they are configured and tested.

## Connections in a project
To give a project its own copy of a connection, create it in the project starting from the standalone one
(or another project's) — or, when the project already holds that connection, update it from that source —
or import an uploaded export with `oic_import_connections`: all in the **discovery** skill (§Starting from
another connection, §Exporting and importing connections). An id may exist in a project and standalone at once.

## Related (Oracle REST, not yet wrapped as tools)
- Clone a whole project: `POST /projects/{id}/clone`.
