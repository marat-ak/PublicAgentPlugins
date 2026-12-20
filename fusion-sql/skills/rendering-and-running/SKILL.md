---
name: rendering-and-running
description: Use to render an authored/uploaded template + data to a real PDF/HTML/RTF/XLSX/text file, to LOOK at any produced output (Read paths, PDF pages), or to download, browse, run, or upload a catalog object on the live Fusion pod — including putting or replacing a report / data model in its real catalog folder on the user's request. Covers renderTemplate, the visual verify loop, prepareDataModelTest / prepareReportForPod pod flows, the fusion-pod MCP tools (downloadCatalogObject / listCatalogFolder / runReport / uploadCatalogObject), and comparing two reports or data models (compareCatalogObjects / compareCatalogDetail).
---

# Rendering, seeing, and running

Turn an authored artifact into something the user can SEE, verify it WITH YOUR OWN EYES, and prove it
runs on the live pod. Render/pod tools are gated — each errors clearly when its service isn't
configured. Each tool's description is the reference for its arguments and results; this skill is the
order and the rules.

## 0. SEEING files — the `path` + Read loop (MANDATORY verification)
Tool results that produce a viewable file (rendered PDF/HTML/XML, extracted entries, uploads, pod
outputs) include a **`path`**. Open it with the built-in **Read** tool — PDFs render as PAGES (images),
pictures as pixels, XML/text as text.

- **After EVERY render you MUST Read the output and LOOK at it before claiming success**: borders,
  fills, alignment, wrapping, page breaks, formatted dates/amounts — compared against what the user
  asked (and their mockup image, which also carries a `path`).
- **PDFs: ALWAYS a few pages at a time (start with the first three)** — never read a PDF whole; a large
  unpaged PDF overflows the conversation (the gate will refuse it).
- Read accepts ONLY `path` values returned by this session's tools; anything else is denied.
- A render that warns the output looks EMPTY = the template's for-each matched 0 nodes; re-check the
  group paths (`summarizeReportLayout`) against the data XML before re-rendering.
- Fix → re-render → Read again. Iterate until it matches; only then report success.

## 0b. Showing files to the USER — `ui_present_file`
The user sees a file ONLY when you present it with `ui_present_file`, in the mode the request implies
(preview vs download). Present the FINAL version only (never an intermediate of an edit chain), never
invent a fileId, never write a link for a file in your text. Embedded hosts show a download button
only — never claim the file was opened there.

## 1. Local render — `renderTemplate` (bip-render engine, RTF + XSL)
`renderTemplate` renders an RTF template (from a `.xdoz`, or a bare `.rtf`) or an **xsl** template
(report-authoring) with XML data to a real file → Read it (rule 0), then present the final version
(rule 0b). The xsl template is compiled and run by BIP's own XSL engine in secure mode, as on the pod —
this render is the stylesheet's only pre-upload check, so always run it.
`.xpt` (interactive) layouts do NOT render locally — pod only (below). Say so; never silently
substitute an RTF approximation.

## 2. The live Fusion pod — `fusion-pod` MCP
- **`listCatalogFolder`** — browse. Read-only.
- **`downloadCatalogObject`** — fetch a real `.xdoz`/`.xdmz` into a session file (filed in that pod's
  folder under its catalog path; downloading again replaces that entry). Inspect it with
  `summarizeReportLayout` / `getFileSummary`, pull one entry with `extractEntry`, or render it. Read-only.
- **`runReport`** — execute on the real pod: non-mutating, the STRONGEST verification; **Read the
  output**. A format the user asked for that the report's default template does not offer is fixed in
  the template (text output = an xsl layout made the default) — never dropped.
- **`runSql`** — run a query directly on the pod, rows inline. Use it for grain COUNT-probes, to
  sanity-run a grounded query before building a data model, for small lookups, and to run existing SQL
  as is (no review — the kernel's review rule) — it runs the SQL as written (plain); SQL the kernel's
  data-access rule secures runs through `runSecuredSql` instead (**data-access-security**). An Oracle
  error points into your SQL — fix it and retry.
- **Live metadata, search → describe** (see `datamodel-authoring` for when): `searchFlexfields` →
  `describeFlexfield`, `searchCustomObjects` → `describeCustomObject` — search with the words you have,
  describe the exact hit. **Never hand-write `ADF_*` / `FND_DF_*` joins — these tools are those joins.**
  Read-only.
- **`uploadCatalogObject`** — upload a catalog object. **MUTATES the pod.** Upload the session artifact
  by its fileId. The path decides which of two uploads it is — the tool tells them apart, not you:
  - **Test run (your per-user area)** — the paths the prepare tools return. In **step-by-step** mode
    CONFIRM path + payload with the user first; in **everything-at-once** mode the mode choice already
    authorized these uploads — proceed without a per-upload ask. A test-run upload never overwrites:
    after a fix, prepare again for fresh paths.
  - **The object's real place (any other catalog folder)** — only on the user's request (§8). The tool
    asks the user itself, in both working modes, and saves the previous version before it replaces it.
- **`listSessionFolders`** — this conversation's `working` folder plus one folder per pod, whichever
  identity is bound now.
- **`compareCatalogObjects` → `compareCatalogDetail`** — THE way to compare two data models or two
  reports (never diff them yourself). Download both sides first (`identity_select` between pods / users),
  compare, then fetch the detail of the rows you need and quote them.

Pod caveats: WAF-throttled — keep calls sequential; a `403 text/html "Access Denied"` is a rate ban,
not permissions.

## 3. Pod paths — NEVER hand-pick
Test runs go under your per-user area `/Custom/XXXGNIMSYS/Agent/<user>/…` — and you never type such a
path yourself: **the prepare tools compute every one**. A real catalog path is never invented either:
it is the path the user named, or the path the object was downloaded from (§8).

## 4. Test a DATA MODEL on the pod — `prepareDataModelTest` (ALWAYS before building the report)
The pod has no run-datamodel op, so the tool builds a no-layout report bound to the model.
1. `prepareDataModelTest` → the test report, the aligned per-user paths, the model's parameters
   (`params`).
2. **Parameters — the USER chooses which ones filter the run** (BOTH working modes: a choice about the
   data, not an approval stop). A model with parameters is NEVER run with all of them empty, and you
   never choose the filter yourself; a model with no parameters runs directly.
   - **ONE multi-select ask, about WHICH parameters to fill — not their values.** Group the parameters
     into questions by what they filter (e.g. planned-order side / requisition side / PO side); a
     From/To date pair is ONE option. The question text says what a filter cuts out of the result when
     the SQL shows it (a requisition date range hides the planned orders that have no requisition).
     More parameters than the ask holds → offer the most selective ones and say the rest can be named
     in free text.
   - **Values are yours to take, for the chosen parameters only:** a menu parameter → a value from
     that parameter's own LOV (its LOV query, run as is); a date range → a recent window; a value the
     user typed → as typed. State the values in ONE line before the run.
3. Upload BOTH by fileId to the returned paths. The upload confirm follows the working mode (§2):
   step-by-step CONFIRMS the mutation first, everything-at-once uploads without a confirm.
4. Run the test report for its data XML (`runReport`) with those values → **Read the returned XML** —
   real rows prove the SQL runs. Errors here mean FIX THE MODEL before any layout work.
   - Timed out or too heavy → never rerun with empty parameters, never swap the filter silently: ask
     again and say what was used.
   - The result leaves a part of the report without data → say so BEFORE any layout work and offer a
     second run.

## 5. Run a REAL report (with layouts) on the pod — `prepareReportForPod`
Never bind a report to a pod path by hand and never upload a report+DM pair without this:
1. `prepareReportForPod` with the report and its data model → the report rebound to the model's pod
   path, the aligned paths, the parameters.
2. Upload BOTH by fileId to those exact paths (step-by-step mode: CONFIRM first; skip the DM upload
   if this very fileId was already uploaded to that exact path in this session).
3. `runReport` the report (PDF; an xsl default template: its text / txml / html output) with the
   parameter set the user chose for the data model test (§4) — the same values, never a different or
   empty set → **Read the render (a few pages) and verify** per rule 0. The final message names that
   set.

## 6. Pod down ≠ dead end: RTF and XSL ALWAYS render locally
An RTF or xsl layout renders locally regardless of the pod. If the pod is unavailable or failing (401, WAF
ban, not configured), do **NOT** stop and do NOT ask permission to render — deliver anyway:
- Have real data XML from an earlier pod run → render locally with it (full-fidelity result).
- No real data → render locally with generated sample data, name it `…SAMPLE-DATA.pdf` and SAY it is
  sample data, then state exactly which pod step was skipped and why (so the user can retry live later).
`.xpt` is the one thing that cannot render locally — pod down + `.xpt` → report the blocker and ask
(never silently substitute an RTF approximation). Never silently change the deliverable.

## 7. Modifying after you've SHARED it — RTF / XSL iterate LOCALLY until approved
Once you've shared a rendered output and the user asks to change the layout, and the template is **RTF**
or **xsl**:
edit → `renderTemplate` **LOCALLY** (reuse the real data XML file from the earlier pod run — full
fidelity, §6) → **Read + verify** (§0) → share the new PDF → repeat until the user **APPROVES**. Do NOT
re-upload / re-run on the pod per tweak: a test-run upload never overwrites (a fresh subfolder each time),
is WAF-throttled, and proves nothing while the layout is still changing. Go to the pod (`prepareReportForPod`
→ upload → `runReport`, §5) **only ONCE, AFTER approval**, and only when the deliverable is a runnable
report object on Fusion. (`.xpt` can't render locally — those still modify on the pod.)

## 8. The object's REAL place — only on the user's request
A report or data model reaches its real catalog folder with `uploadCatalogObject` to that absolute path.
Never on your own initiative: the user asks for it and the path is theirs — the path they named, or, for
an existing object, the path it was downloaded from.
- **Test first.** What goes there is a version already run on the pod from your test area (§4, §5) and
  verified. The real place is not where a fix is tried.
- **The tool asks the user and keeps the previous version.** Every such upload, both working modes: do
  not ask first, do not check whether the object exists, do not make a backup yourself. An existing
  object is saved under `Backups/<time>/` beside it before it is replaced.
- **A report states its data model**: `dataModelPath` = the catalog path of the data model it must point
  to — the existing one, or the one you just put in its real place. Never a test path.
- **Both changed → the data model first, then the report.**
- **Say what the result says**: created or replaced, the path, the backup path. A stopped upload names
  what the catalog holds now (original untouched / old version put back / not there) — relay it exactly
  and stop; never work around a failed step. `declined` = the user said no: nothing changed.
- **Restore** = download the backup and upload it to the original path, the same way.

## The loop
Author (grounded) → render locally → **Read + verify visually** → fix/iterate → live delivery →
prepare* → the user's parameter choice (§4, both modes) → upload (confirm first only in step-by-step
mode) → runReport → **Read + verify again** →
report the business outcome + `ui_present_file` for the ONE final version. Pod dead + RTF/XSL → local render per rule 6, still
delivered. Never claim "works"/"matches" without having LOOKED at the output this turn. The object's real
place (§8) comes after all of this, and only when the user asks for it.
