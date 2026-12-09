---
name: new-integration
description: Use when a NEW integration is made in the tenant, standalone or inside a project — CLONING an integration (oic_clone_integration — a new version of the same integration, or a new integration under a NEW code/name — "clone X as Y", "copy X to a new integration", "duplicate", "save as", "create Y from X", "make a new version") or CREATING a new, empty one (oic_create_integration — "create a new integration", "new scheduled integration", "event-triggered integration", "from scratch").
---

# A new integration — clone an existing one, or create an empty one

## Clone an integration — `oic_clone_integration`
The designer's Clone: a new integration (or version) built from an existing one; the source is untouched.
The source is named by its code, version and project; the TARGET code picks the mode:
- **New version of the same integration** — target code = source code. The version is bumped off the
  highest existing one unless given (01.00.0007 → 01.00.0008); the name stays the source's. The way to
  iterate on a copy while the current version stays intact.
- **New integration under a new code** — the new code needs a name AND a version. Take code, name and
  version from the user's request; whatever it leaves open → ASK (AskUserQuestion) — never invent a name,
  never assume a version, never derive the code yourself (offering the designer-style identifier of the
  name — upper case, underscores — as an option is fine).
- **Scope is explicit.** The instance = the bound tenant. The project follows the pinned scope choice
  (instructions.md §Integration scope): none = the standalone source, a project = that project's; the
  clone lands in the same scope. Another tenant or another project is not this tool.
- **Clash = nothing changed.** The target code|version is checked first; if it is taken the call errors
  and the tenant is untouched — report it and ask for another code/version, never retry with one you
  made up.
- **Result check.** The clone is CONFIGURED, not activated (activation is a separate agreement —
  the activation skill §Activate). Confirm it with `oic_list_integrations` (its scope, searching the new code) before reporting
  it done.

## Create a new, empty integration — `oic_create_integration`
The designer's Create: a new integration with no source (from an existing one = `oic_clone_integration`, from an
uploaded archive = `oic_import_integration`). The kind is App Driven (no trigger, no activities),
Scheduled (the tenant adds the schedule trigger and a stop) or Event (started by an event: the tenant adds
an event trigger that subscribes to nothing yet, and a stop — the events skill).
- **Nothing is defaulted.** Take code, name, version and kind from the user's request; whatever it leaves
  open → ASK (AskUserQuestion) — never invent a name, never assume a version or kind, never derive the code
  yourself (offering the designer-style identifier of the name — upper case, underscores — as an option is fine).
- **Scope is explicit.** The instance = the bound tenant. The project follows the pinned scope choice
  (instructions.md §Integration scope): none = standalone, a project = inside it (that path is not
  live-proven: rely on the result check).
- **Clash = nothing changed.** The target code|version is checked in that scope first; if it is taken the call
  errors and the tenant is untouched — report it and ask for another code/version, never retry with one you
  made up.
- **Result check.** A verified result = the re-read found it. An unverified one = the tenant accepted the
  create but the re-read did not confirm it: NOT done — confirm with `oic_list_integrations` (its scope,
  searching the code) before any next step.
- **What exists after it.** INPROGRESS, never activated (activation is a separate agreement — the activation skill §Activate,
  once the flow is complete); no workspace opened, nothing locked. An App Driven integration with no trigger is a valid state to keep.
- **First trigger of an App Driven flow** → the adapter-wizard skill, after opening it with the lock (the
  result's note names the call).
- **The trigger of an Event integration** exists already and subscribes to nothing → the events skill.
