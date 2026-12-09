---
name: replace-connection
description: Use when a connection of an integration is REPLACED by another connection (oic_replace_connection — "replace the connection", "switch it to connection Y", "use the new connection instead", "point the step at another connection") — THE way to move an existing trigger or invoke step to another connection, standalone or inside a project; never the adapter wizard, never delete-and-rebuild.
---

# Replace a connection of an integration — `oic_replace_connection`
One connection of one integration version is replaced by another connection — the Replace action of the
designer's Configure page. A live MUTATION of the integration: every step on the replaced connection moves
to the new one. No workspace, no adapter wizard.
- **This is THE way to move an existing trigger or invoke step to another connection.** Reopening the step
  in the adapter wizard keeps its connection, and deleting and rebuilding the step is not needed — never
  propose either for a connection change, and never say it cannot be done.
- **Only on the user's explicit request.** Which connection is replaced and which one takes its place are
  both the USER's choice. The replacement is not named → get the connections Oracle offers for it from the
  tool (it lists them and changes nothing), show them, ASK, and wait.
- **The version is not open for editing.** A workspace of this conversation on that version is committed
  or released first (the user's go, as always for a release); a lock held by someone else is theirs.
- **Only a CONFIGURED version.** An activated one is refused: deactivating it first is the user's own
  request (the activation skill §Deactivate) — tell them that order, never deactivate on your own to get the replace through.
- **The confirmation is the TOOL's.** The tool itself asks the user to confirm, naming both connections,
  the version and the steps, before anything is written. Do not pre-ask that question or repeat it. A
  decline = nothing changed: say so and stop there. If the tool answers that this client cannot show the
  confirmation, nothing was changed either — report it as is.
- **Result check.** Report it replaced only on the replaced state. Unverified = NOT done: re-check with
  `oic_get_integration`. Refused = nothing happened — say why. Anything of that version loaded earlier in
  this conversation (archive, blueprint) predates the change: reload it before reading it again.
- **The old connection stays.** Nothing deletes it; whether anything else still uses it is
  `oic_connection_usage`. Activating the version is a separate agreement (the activation skill §Activate).
