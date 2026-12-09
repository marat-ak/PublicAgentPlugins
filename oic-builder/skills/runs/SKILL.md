---
name: runs
description: Use when the user wants to RUN, TEST or DEBUG an integration, or to ANALYZE its runs. DEBUG = a LIVE run — the user runs a REST-triggered or scheduled integration, standalone or in a project, in the run panel (oic_run_panel — "debug it", "run it", "test it", "try this integration", "send a request to it", "submit now", "run the schedule once") and that run is then analysed; "debug X" with no run named = suggest the run panel, never its past runs on your own. ANALYZE = a run that already happened — why it failed / where it errored / why a ForEach looped N times / which node was slow / what a node emitted — or the same question over MANY runs (the last N executions, which run did X, how a value differed across runs). Blueprint-first, then a bounded OVERVIEW, then targeted search/drill/payload; multi-run questions use the batch tools (oic_runs_load / oic_runs_search / oic_runs_extract), never a loop of single-run calls. NEVER dump the full runtime stream into reasoning.
---

# Running and debugging an integration, analyzing its runs

## Debug ≠ analyze — which run

- **DEBUG = a LIVE run.** The user runs the integration in the run panel NOW, then you analyse THAT run. The
  past cannot be debugged.
- **ANALYZE = a run that already HAPPENED** — one the user names, or runs found with the run list.
- **"Debug <integration>" with no run named → SUGGEST the run panel; never go to its past runs on your own.**
  ASK (AskUserQuestion): **Open the run panel** (recommended — the user runs it now, you analyse that run) or
  **Analyze past runs** — and wait. Run panel → §The run panel; once the user has run it, the run's id from
  the panel, then §1 on. Past runs → §2.
- **A run is named, or the words are about the past** ("analyze", "why did it fail yesterday", "the last N
  runs", an instance id) → past-run analysis, no ask.
- **The run panel cannot be used** (the tool refuses, or it is not among your tools) → say why, from the
  refusal's reason, and offer past-run analysis. Never another way of running it.

## The run panel — run, test or debug live (`oic_run_panel`)
For a REST-triggered or a scheduled integration, standalone or inside a project alike. The user runs it, never
you: `oic_run_panel` opens the integration's run form in the user's side panel, where the USER fills the
request and presses Run. A scheduled integration gets its Submit now form instead (its schedule parameters);
it is submitted as the signed-in user — no other user can be chosen.
- **Never call the integration yourself** — not through `oic_raw_api`, not any other way, not "to check it".
- **Never report a run result you were not shown.** The request, the answer and the run's status stay in the
  panel. Tell the user in one line that the run form was requested for that integration and version — for a
  debug, also that you analyse the run once they have run it; never say it ran, finished or failed.
- **Which version:** the ACTIVATED one. The user named only the code → find its activated version with
  `oic_list_integrations` (status filter); more than one activated (different majors) → ASK. The scope follows
  the pinned scope choice (instructions.md §Integration scope).
- **On a refusal say why**, from its reason: not activated (activating is a separate agreement — the activation
  skill §Activate), not REST-triggered (SOAP- or event-triggered integrations have no run form — standalone or
  inside a project makes no difference), no usable endpoint URL, no usable Submit now address or schedule
  parameters (scheduled), no usable design host. Then offer past-run analysis.
- **Do not reopen it unasked:** opening it for another integration replaces the panel, and a run the user is
  waiting for is lost.
- **The run the user made there → ask the panel first.** When the user points at the run they ran in the
  panel ("this run", "the instance", "analyse it", "why did it fail"), and after every debug run, the FIRST
  call is the run form's page tool `get_instance_id` (app `api-run`, called through `ui_app_tool`; the turn's
  open-panel block lists it) — it returns that run's instanceId. Then §1 on with that id. Never search or
  list runs to guess which one the user means. No run in the panel yet, the panel not open, or a refusal →
  say so and ask the user for the run (or offer to list recent runs) — never guess. The id is the only thing
  read from the panel: never report a run answer or status you were not shown.
- The tool exists only where the chat can show the panel. When it is not among your tools, say the run form is
  not available here and offer past-run analysis — never substitute another way of running it.

## Analyzing a run — two disciplines

The runtime activity stream of a real run is HUGE (deep trees, per-iteration nodes, payloads). Reasoning
about behaviour by pulling that whole stream in is the mistake this skill exists to prevent. Two disciplines
govern everything below:

- **NEVER dump the full activity tree.** Work from bounded summaries and targeted queries; let the tool hold
  the parsed stream server-side and hand you only the slice a question needs.
- **Payloads ONLY when the question needs a body.** Never fetch a node's payload to reason about STRUCTURE —
  structure comes from the blueprint, not from runtime bodies.

Runtime loads run against the signed-in instance; runtime and design reads name the instance folder they
read (instructions.md §Where loaded data lives).

## 1. Build the mental model from the BLUEPRINT, not the run

Before touching runtime, understand the integration's DESIGN. `oic_blueprint_view` (cached per conversation,
cheap to re-call) is the bounded structural map: the trigger, every node (list/read, ForEach loops, maps,
invokes, routers/routes, scopes), and what calls what. Open the integration read-only for this in ONE call —
`oic_open_integration` without the lock (it also loads the archive and blueprint, so `oic_blueprint_view` /
`oic_describe_activity` answer from the cache at once). Your model of "what SHOULD happen" is built here;
the run tells you what DID.

**A run names the design to open.** When the request starts from a run (an instanceId), load it first
(`oic_load_flowactivity`): its run record is Oracle's record of WHAT ran — the integration (name, code,
version) and its project (none = standalone). Open exactly that integration, in that project (none = the
standalone one). The run's project is a fact read from Oracle — never asked, never searched for
(instructions.md §Integration scope).

**The report opens with what ran.** Every run analysis starts with one line per run:
`Integration name (CODE version) · Project: Name (CODE)` — `Project: CODE` when the record carries no
name, `· Standalone` when it has no project. In a call tree (a run whose invokes started other
integrations' runs) that line is given for the root AND for every child run, each from that child's own
run record — a child can live in a different project than its parent.

**Child runs of a call tree.** An invoke that called another integration shows `-> CODE [project P |
standalone]` on its search / children lines (and the drilled node names its target integration and
project) — read from the invoke's own request path, which always carries the callee's scope. Find the
child's run with `oic_list_instances` for that code, in that project (none when standalone), over a range
spanning the parent's received..end; then load it: its run record confirms integration and project. An
invoke without a target is one whose stream names no callee (a native Local Integration invoke, a templated
path): say so and take the callee from the design or ask — never guess it.

## 2. Get the instanceId, then the OVERVIEW — never the full tree

A run is addressed by its `instanceId`: the run the user made in the run panel → from the panel (§The run
panel), a run that already happened → the id the user names or `oic_list_instances`. Then:

The `oic_activity_flow` overview returns a TINY summary — did it fail and WHERE, the hoisted error root
cause, node/error counts, and a shallow skeleton (top-level nodes + collapsed subtree counts). It is
deliberately not the full tree. The stream is fetched + parsed ONCE per instanceId and cached in this
conversation; later queries reuse it (`oic_reload_flowactivity` re-fetches a run that progressed). A
`410 Gone` means the run's stream was purged — pick a more recent run.

**A run's status is not its error state.** Status says how the run ENDED: a fault caught by a scope or
global fault handler leaves the run COMPLETED (no recoverable faults) while a node inside it errored.
- "Was there an error / why did it fail / is it still failing / are the runs clean" is answered ONLY from
  the loaded flow: load the run (`oic_load_flowactivity`; several runs: `oic_runs_load`) and search it for
  failing nodes — the overview's outcome and error nodes, the `oic_activity_flow` search over failing
  nodes, the batch rows' outcome and error count. Never conclude "no errors" from a status, a run-list row
  or the recoverable-faults flag.
- Finding the failing runs of an integration = load its runs over the window with NO status filter and
  take the ones whose outcome is errors. A FAILED filter lists only the runs whose fault reached the end.
- Report such a run as COMPLETED with its errors (the failing node and message), never as "completed".

Read the overview to decide the ONE question worth drilling. **A failed run's implicit goal is "why did it
fail" → go straight to the hoisted root cause / the error nodes.** For a broad or unpinned request ("check
this run", "is it healthy"), do NOT trawl — ASK what to verify first (instructions.md: when requirements
don't decide, ASK).

## 2b. MANY runs → the batch tools, ONE call per step (never a loop of single-run calls)

The moment a question spans more than one run — "the last 10 runs", "which run processed file X", "what
filter did each run send", "did the error start today", "compare the file counts" — stop using the
per-run ladder in a loop. Each single-run call is a full model round-trip; ten runs × four calls is the
cost this section removes. The load runs against the signed-in instance; search and extract read that
instance's folder (signed in to it or not):

0. A question over EVERY run of a period (more than one page — counts, "all failures last week") is
   PLAN → ASK → FETCH with `oic_list_instances`: the plan (UTC, both ends explicit) only COUNTS. A plan
   that needs confirmation is a cost the user has not agreed to: ask with AskUserQuestion before fetching
   — state the run total (beside the schedule's expected runs when given), the call count and time
   estimate, and offer: fetch all / only a status (the per-status counts show what that saves) / a narrower
   range / counts only. Fetch only on their choice: the fetch writes the full list to ONE file of this
   conversation's tree (the result names its tree path); read it with `oic_file_read` or search it with
   `oic_grep`, then feed chosen ids to step 1. The user gets that file only through `oic_file_export`. A plan that needs no confirmation is fetched directly.
1. `oic_runs_load` — the run set is an explicit id list OR a selector over the `oic_list_instances`
   filters (code, time window or range, status, version, project — the integration's search-result
   project, none when it has none: without it only standalone runs are listed; the result says which).
   ONE call lists the runs server-side (newest first, ≤ 50) and downloads their streams IN PARALLEL
   (bounded pool, automatic backoff on throttling). Returns one compact row per run — integration name,
   project (none = standalone), outcome, status, start, duration, node/error counts, the first error's
   node + `#identifier` + message, cache state — and NEVER a tree. `purged` (410) and `failed` (with HTTP
   status) are per-run states, not batch failures; pending runs mean the time budget ran out — call again
   with those ids (loaded runs are hits). External payload bodies are downloaded only on request, for the
   nodes a node selector names: use a selector, never all bodies, unless the question is literally about
   every body.
2. `oic_runs_search` — the §4 filters plus error-text and payload-text regexes (payload text = the "which
   run saw file X" question Oracle's monitor cannot answer) — run ONCE across the loaded set, grouped per
   run. It lists ids you never loaded, and says when external bodies were not searched — a miss there
   proves nothing until you load them (step 1, with a node selector).
3. `oic_runs_extract` — picks the SAME node in every run (by `#identifier` exactly, or milestone /
   adapter / text) and returns its facts plus ONE value extracted from its body (an XPath — `count(...)`
   for counts —, a regex, or a JSON path). A body that is external and not downloaded is reported as
   needing a load — `oic_runs_load` with the same node selector, then re-run. Cache-only: it never
   downloads.

Worked shape — "which filter did the SFTP list send and how many files came back, over the last 10 runs":
load the last 10 runs with the bodies of the FTP list node, extract a count of the `File` elements from
that node in every run, then extract the `<Filter>` value with a regex — three calls, not forty. Then, if
ONE run needs drilling, drop to the single-run ladder (§2–§6) for THAT instanceId only — it is already
cached.

Selection discipline still applies: a run set is ALWAYS explicit — a selector with a code or an id list.
The tools never default to "all runs" or "the last run"; if the question does not pin the set, ASK.

## 3. Correlate runtime ↔ design by `#identifier`

Every activity node carries a `#identifier` correlation key that maps to a blueprint node. This is the hinge
of the whole workflow: a runtime finding (an error, a slow node, a loop with the wrong count) is turned into
a DESIGN node by looking its `#identifier` up in `oic_blueprint_view` / `oic_describe_activity`. Reason about
the fix on the design node, never on the raw runtime record.

## 4. Targeted SEARCH — find the interesting node without seeing them all

The `oic_activity_flow` search queries the flat index; filters compose: only the failing nodes (paginated —
the way to enumerate them all), one adapter kind, text over milestone + message, the milestone alone, a
loop iteration-count range (the loop that ran too few / too many), one node's SUBTREE, nodes at/over an
elapsed threshold (the slow-node question).

## 5. DRILL one node — pages, never expands

Drilling ONE node returns it plus its immediate children, PAGINATED. Big loops are the reason for this: a
loop with thousands of iterations pages its children — never expand it whole. Loops also carry an event
cap (~20K events): when a loop reports more iterations than children loaded, the tool says so — the full
log lives in the platform's flow log, not this stream.

## 6. PAYLOAD on demand — one body

The `oic_activity_flow` payload view fetches exactly ONE node's body, only when the question is about a
VALUE (what was sent/received, why a mapped field was empty). Some nodes have no payload; the tool says so.
Never bulk-pull payloads INTO REASONING — when the USER wants the payloads themselves, that is an EXPORT
(below), not a loop of payload reads.

**Showing a payload to the USER → `oic_preview`.** "Show me the payload / the request body of node X / that
XML / this branch" is ONE call: the user sees the content as a card in the chat, and your result names the
card — the body never comes back to you. Never quote or paste payload content yourself (not even what an
earlier payload read returned). The selection is one branch or value (the `oic_extract` selector); ONE
base64 string of text is decoded and shown. When the tool asks for the format, give it from what the
payload states or ask the user; binary / too-large content = offer it as a file (`oic_extract` below). SHOW
is the whole request: after `oic_preview` do NOT read, grep or summarize what you showed unless the user
asks a question ABOUT it — a closing offer may propose it ("Check the order status in the response?").
When a read IS asked, make ONE targeted call (the payload view, `oic_file_read` on the payload's file, or
`oic_grep` with the exact pattern), not regex iterations.

**Payload attribution comes before payload reasoning.** An invoke logs up to FOUR bodies, not two: OIC's
inner prepared payload (almost always XML — Oracle's canonical form) AND the wire payload the adapter
actually sent/received, for BOTH the request and the response (with tracing on, all four are present). So
a JSON REST invoke shows an XML request + a JSON request, then an XML response + a JSON response. Seeing
an XML body does not make it the response; seeing a JSON body does not make it the request. Decide which
bodies are request and which are response from the stream's position / label / direction markers FIRST,
then match the error message against the WIRE payload of the correct direction ("could not parse the
payload" is about the wire REQUEST body, not the inner XML you happened to read).

**Wire vs native** names which of the two you mean: wire = the real bytes sent to / received from the
endpoint (real media type — JSON stays JSON); native = OIC's internal XML. Wire is the default; where a
side has no wire payload the tool returns the native one and SAYS so (never present that as wire). Nodes
carry their kind + direction; the batch load, extract and export tools take the kind. Inline vs external
is size-driven and not your concern: every tool resolves both. Wire/native nodes exist only at Debug
tracing.

**Payloads for the USER → `oic_export_payloads`.** "Give me the payloads / wire data / messages of these
runs" is ONE call with conditions (the runs, optionally the node and the kind) that returns one zip.
Present it with `ui_present_file` (instructions, Files for the USER); report from its manifest what fell
back wire→native and what was skipped. A pending answer = budget hit, no file: call again. Never hand over
a server path, and never build the file list yourself.

**A file INSIDE a payload → `oic_extract`, then `oic_file_export` only for a file id.** When a payload
carries a document / attachment / image (typically one base64 field) or the user wants a payload or one
branch of a message AS A FILE ("save as a file", "download", "preview the file"), read the payload first
(the payload view), then cut it out with `oic_extract` — extract only, it returns metadata. Your
decisions, from what the payload shows: the ONE value or branch to select; whether it IS a base64 string
(decoded strictly to bytes — a not-base64 answer means it was not) or text / JSON / XML; the file name —
from the payload's own file-name field, or ASK the user, never made up; the media type when the payload
states it (else the tool derives it or asks for it). An external body is downloaded for that node only.
Across runs: ONE call over the run set, each run's file name taken from a path into its payload; the
result lists what was extracted and what was skipped, with reasons. Extracted files are files of the tree:
read one with `oic_file_read`, search them with `oic_grep`. Call `oic_file_export` ONLY when a file id is
needed — the user wants to see or download the file — then present it with `ui_present_file` (mode from the
request — instructions, Files for the USER).
Never decode, quote or regex-strip base64 by hand.

## 7. From finding to FIX

WHERE the fix goes is a separate, governed decision — invoke the **fix-placement** skill before proposing any location: the node that errored is where a broken obligation was DETECTED, not necessarily where it was broken.

Correlate the failing/anomalous runtime node to its blueprint node (§3), read that node and its map with the
existing tools (maps · structural-nodes · source-material), identify the cause, then propose or apply the fix
per instructions.md (ASK when the change isn't determined; verify per the verification skill).

Diagnostic principle worth stating once: **a ForEach that ran FEWER iterations than its source list has almost
always been bound to the wrong repeating element** — cross-check its blueprint for-each xpath against the
schema's repeating element (the maps skill: for-each only over the schema-repeating element; the
structural-nodes foreach xpath). An overview error root cause, a loop's iteration count, and one payload are
usually enough to prove which — in that order of cost.
