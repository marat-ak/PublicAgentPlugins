---
name: import-integration
description: Use when an archive becomes a live integration, or an integration goes from one instance to another — IMPORTING an archive the user uploaded (oic_import_integration — an .iar, or a .car project deployment archive — "import this archive", "put this .iar into the tenant", "import it into project X") and COPYING an integration between two instances, standalone or of a project ("copy X from this instance to that one", "move it to the other environment"). A mutation, only on the user's request — the tool itself asks the user before it overwrites an existing version, and always for a .car (a .car is imported as its own project — never into a project of the user's choice, never as standalone integrations).
---

# Importing an archive into a tenant, copying an integration between instances

## Import an UPLOADED archive into a tenant — `oic_import_integration`
When the user attaches an `.iar`/`.car`, `oic_import_integration` puts it into that tenant (an `.iar` also
inside a project of it). The code|version come from the archive itself. It is a MUTATION and the only one
in this flow. An `.iar` (ONE integration) follows the rules right below; a `.car` — a project deployment
archive — has its own, in §A project deployment archive:
- **Only on the user's request** to import that archive into that tenant (and project, if any). One call:
  the tool checks the target itself.
- **Nothing on that code|version** → it is imported, no question.
- **The overwrite confirmation is the TOOL's.** When that code|version already exists, the tool itself
  asks the user to confirm the overwrite — naming the instance, project, code, version, its current status
  and the archive file — before anything is written. Do not pre-ask that question or repeat it. A decline
  (state declined) = nothing changed: say so and stop there. If the tool answers that this client cannot
  show the confirmation, nothing was changed either — report it as is.
- **An ACTIVATED target, or one whose status the tenant does not report, is refused** — nothing changed,
  no question. Deactivating is the user's separate decision (the activation skill §Deactivate); say why it was refused.
- **What an overwrite would change** = the `oic_compare_integrations` diff of live-vs-upload — show it
  before the import when the user asks to see it.
- **Result check.** Imported or replaced = the re-read found it: CONFIGURED, not activated, and its
  connections may be unconfigured in this tenant — `oic_verify` it, and continue with its code and version
  like any other live integration. Unverified = NOT done: confirm with `oic_list_integrations` (its scope,
  searching the code) before any next step. Activation stays a separate agreement (the activation skill §Activate).

### A project deployment archive (`.car`) — one handling, whatever its source
A `.car` reaches `oic_import_integration` as the user's upload or as the copy of a project integration
from another instance (§Copy, below). Either way the WHOLE archive is imported — nothing picks one
integration out of it — and:
- **It is imported as a PROJECT — its own.** A `.car` goes in by Oracle's project import: the project is
  the one the archive is of, with its integrations in it. It is never imported as standalone integrations
  and never into a project the user names — the tool takes no target project for a `.car` and refuses one.
  When the user asks for a `.car` "into project X" or "as standalone", say that this is not possible for a
  deployment archive and what the import does instead, and go on only when that is what they want.
- **The target is not read.** For a `.car` the tool checks nothing on the target, before or after the
  import: none of the `.iar` rules above about the target hold — no "exists there", no "activated", no
  refusal on the target's account, no re-read. What Oracle does when that project is already there is
  Oracle's answer — never predict it.
- **The TOOL asks the user to approve the import — always.** Its one question describes the archive
  itself: every integration in it, the connections, schedules, event types and lookup files it carries,
  what it holds that could not be described, where it comes from and the target instance. Do not
  pre-ask that question, do not repeat it, and never describe the archive's content to the user from your
  own reading in its place. A decline = nothing changed: say so and stop. If the tool answers that this
  client cannot show the question, nothing was changed either — report it as is.
- **Report the import exactly as the result states it.** The result carries what was sent and Oracle's
  own answer — nothing read from the target. Imported = Oracle's import job ended successfully: say that
  the archive was imported as a project and give the user Oracle's answer (the project it names, what it
  says it did); never say that an integration was verified or activated. Accepted but not finished =
  Oracle took the archive and the end of its import was not seen: say exactly that — not known whether it
  was imported — do not send the archive again, and look at the project list. An error is Oracle's
  refusal: report its text as it is, and do not try another way unless the user asks. Never fill a gap
  with what an import usually does.
- **Afterwards nothing of the archive is loaded for the target.** To see what is there, or to go on with
  one of its integrations: `oic_list_projects`, then `oic_list_integrations` in that project's scope, then
  load or open it by its code, version and project like any other live integration. Activation stays a
  separate agreement (the activation skill §Activate).

### Copy an integration from one instance to another — the same tool, another source
`oic_import_integration` also takes, in place of an uploaded archive, an integration this conversation
LOADED from another instance — the copy of an integration between two instances, standalone or of a
project:
- **Order.** Signed in to the SOURCE instance: `oic_load_iar` the integration (the download keeps its
  archive file in that instance's folder) — with its project when it is a project integration. Then sign
  in to the TARGET instance and import it, naming the source instance, code and version (and the source
  project). Nothing is downloaded by the import; a source that is not loaded comes back as not loaded —
  load it first, on the source's sign-in.
- **A STANDALONE source is an `.iar`: the rules of the uploaded `.iar` hold** — only on the user's request,
  the target instance (and project, if any) is the user's choice, an existing version is confirmed by the
  TOOL, an activated one is refused, the result is checked the same way — and the copy arrives CONFIGURED
  with its connections to set up in the target.
- **A PROJECT source is a project deployment archive**: §A project deployment archive holds, all of it —
  it is imported as its own project (no target project), the target is not read, the tool asks the user
  to approve it, always.
- **The archive itself for the user** (to keep it, to import it by hand): `oic_file_export` on the
  archive file the load kept, then `ui_present_file`.
