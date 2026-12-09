---
name: activation
description: Use when an integration version goes live or off, or its schedule is halted, standalone or inside a project — ACTIVATING a version (oic_activate_integration — "activate", "deploy this version", "make it live"), changing the tracing level of an ACTIVE one (oic_set_tracing_level — "set tracing to debug", "turn payload tracing on"), DEACTIVATING an activated version (oic_deactivate_integration — "deactivate", "take it offline", "turn it off"), PAUSING or STOPPING the schedule of an activated scheduled integration (oic_pause_schedule / oic_stop_schedule — "pause the schedule", "stop the scheduler", "cancel the scheduled runs"). Each is a live mutation, only on the user's explicit go.
---

# Activation — activate, deactivate, pause or stop a schedule

## Activate an integration — `oic_activate_integration`
The designer's Activate, on one version — a live MUTATION of the tenant (it starts serving traffic or runs).
- **Only on the user's explicit go.** Activating is never a side effect of another task (clone, create,
  import, edit). The user's request names the version to activate; otherwise ASK (AskUserQuestion) — never
  pick "the latest" yourself. The scope follows the pinned scope choice (instructions.md §Integration scope).
- **The tracing level is the user's choice** — Production, Audit or Debug — asked if their request does not
  say it, never defaulted. Audit and Debug write payloads (possibly sensitive) to the activity stream and
  Oracle resets Debug to Production after 24 hours — say so when they pick one. The version's other
  activation settings are kept as they are.
- **Already ACTIVATED** = nothing is sent. To change the level of an ACTIVE integration use
  `oic_set_tracing_level` (the designer's tracing-level dialog) — not a re-activation.
- **No deactivate first.** Oracle deactivates the previously active version of the same major version by
  itself when the new one activates.
- **Scheduled integration.** Before activating, the tool STOPS the running schedule of every OTHER
  activated version with the SAME MAJOR version (activating 01.00.0012 → only other 01.xx versions);
  an active version of another major (02.xx) is left untouched and reported. A stop that fails or does not
  take effect activates nothing.
- **The stop confirmation is the TOOL's.** When a stop is due, the tool itself asks the user to confirm it,
  naming the exact versions ("Scheduler of X 01.00.0006 will be STOPPED to activate 01.00.0009."), before
  anything is written. Do not pre-ask that question or repeat it — the user's go on the activation is all
  you ask. A decline (state declined) = nothing changed: say so and stop there. If the tool answers that
  this client cannot show the confirmation, nothing was changed either — report it as is.
- **No schedule is ever started** — not the new version's, not the stopped one's. After a scheduled
  activation, tell the user where each schedule stands (the result lists it) and that starting a schedule
  is their decision; there is no tool for it.
- **Failure AFTER a stop: tell the user, the user decides.** If the activation fails or is not confirmed
  after a schedule was stopped, the error / note names every schedule that was stopped and REMAINS STOPPED
  (that version still activated, not running on schedule). Surface exactly that to the user — which
  schedule is stopped, and that nothing restarted it — and ASK what they want (restart that schedule in
  the designer, retry the activation, or leave it); then WAIT for their answer. Never retry, restart or
  work around it on your own.
- **Result check.** Report it active only on the activated state. Pending / unverified = NOT done:
  re-check with `oic_get_integration` before saying it is live. Refused before any change (not complete
  or not CONFIGURED, a schedule state the tool does not know) = nothing happened — tell the user why.

## Deactivate an integration — `oic_deactivate_integration`
One ACTIVATED version stops processing — a live MUTATION of the tenant: it takes no new messages, and
requests still pending are lost.
- **Only on the user's explicit request** to deactivate that version. Never as a side effect of another task
  (an import refused for an active target, an edit, a clone), never "to be safe". The scope follows the
  pinned scope choice (instructions.md §Integration scope); the user named only the code → find its activated
  version with `oic_list_integrations` (status filter); more than one activated (different majors) → ASK.
- **The confirmation is the TOOL's.** The tool itself asks the user to confirm, naming the instance, project
  and version and the effect, before anything is written. Do not pre-ask that question or repeat it. A
  decline = nothing changed: say so and stop there. If the tool answers that this client cannot show the
  confirmation, nothing was changed either — report it as is.
- **A scheduled integration whose schedule runs is refused.** Its schedule is stopped first — the user's own
  request and its own confirmation (§Pause or stop a schedule) — and only then is it deactivated. Tell the
  user that order; never stop a schedule on your own to get the deactivation through.
- **An integration that subscribes to an event:** the result marks it. What happens to events published
  while it is inactive is not known — tell the user exactly that.
- **Result check.** Report it deactivated only on the deactivated state. Pending / unverified = NOT done:
  re-check with `oic_get_integration`. Already inactive or refused = nothing happened — say why.
- **Activating it again** is a separate agreement (§Activate).

## Pause or stop a schedule — `oic_pause_schedule` / `oic_stop_schedule`
The schedule of ONE activated scheduled integration version — a live MUTATION of the tenant.
- **Only on the user's explicit request** to pause or stop that schedule. Never as a side effect of another
  task, never "to be safe", never to work around something. The scope follows the pinned scope choice
  (instructions.md §Integration scope); the version is the ACTIVATED one — the user named only the code →
  find it with `oic_list_integrations` (status filter); more than one activated (different majors) → ASK.
- **Pause ≠ stop — use the one the user asked for.** Pause: runs already in progress finish, no new run
  starts; when the schedule is resumed, the run that fell due while paused runs. Stop: every run of the
  schedule is CANCELLED and none starts until the schedule is started again. The user's words are ambiguous
  ("turn the scheduler off", "halt it") → ASK which one, saying that difference.
- **The confirmation is the TOOL's.** The tool itself asks the user to confirm, naming the version and the
  effect, before anything is written. Do not pre-ask that question or repeat it. A decline = nothing
  changed: say so and stop there. If the tool answers that this client cannot show the confirmation,
  nothing was changed either — report it as is.
- **Only a RUNNING schedule** is paused or stopped. Refused before any change = nothing happened — tell the
  user why: not found in that scope, not a scheduled integration, not activated, no schedule defined,
  already stopped, or a schedule state the tool does not know (a paused one included — stopping a paused
  schedule is not possible here yet).
- **Result check.** Report it paused / stopped only on the paused / stopped state. Pending (Oracle accepted,
  the schedule still reports running) or unverified = NOT done — say exactly that.
- **No resume and no start tool.** Resuming a paused schedule or starting a stopped one is the user's
  decision and is done in the designer — say so; never work around it.
