// The oic MCP's own tool description + input schema is the ONE source of a tool's arguments, their meaning,
// return shape, limits and errors. The plugin says WHEN / WHY / in which ORDER and carries the domain rules;
// a tool name appears only as a pointer. This guard fails on an argument recipe in instructions.md or a skill:
// an argument list after a tool name, a call with parentheses, an argument assignment after a tool name, or a
// return shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
function* walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) { if (n !== 'tests' && !n.startsWith('.')) yield* walk(p); } else if (n.endsWith('.md')) yield p; } }

const RECIPES = [
  [/\boic_\w+`?\s*\{/, 'argument list after a tool name (oic_x {a, b})'],
  [/\boic_\w+\(/, 'call syntax (oic_x(…))'],
  [/\boic_\w+`?\s+[a-zA-Z]+\s*:\s*["'`\w[{]/, 'argument assignment after a tool name (oic_x arg:value)'],
  [/(→|->)\s*`?\{\s*[a-zA-Z]/, 'return shape (→ {…})'],
];

test('no argument recipes in the oic-builder instructions or skills', () => {
  const hits = [];
  for (const f of walk(root)) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      for (const [re, what] of RECIPES) if (re.test(line)) hits.push(`${relative(root, f)}:${i + 1}: ${what}: ${line.trim().slice(0, 140)}`);
    });
  }
  assert.deepEqual(hits, []);
});

// A file that exists goes to a tool BY REFERENCE (2026-12-08): the rule is in the instructions, and no skill
// teaches the wizard's file upload as text only.
test('instructions carry the by-reference rule; no skill teaches a text-only file upload', () => {
  const t = readFileSync(join(root, 'instructions.md'), 'utf8');
  const rule = t.split('\n').find((l) => l.startsWith('- By reference:'));
  assert.ok(rule, 'the By reference rule line');
  for (const re of [/`oic_wizard_file`/, /`oic_import_lookup`/, /by its tree path/, /by its file id/, /never read it and paste its content/, /never call `oic_file_export` only to get a file id/, /only when you wrote or changed/]) assert.match(rule, re);
  const hits = [];
  for (const f of walk(join(root, 'skills'))) if (/raw text in\b|\(raw JSON\/XML text\)/.test(readFileSync(f, 'utf8'))) hits.push(relative(root, f));
  assert.deepEqual(hits, []);
});

// A project deployment archive (.car) is sent without reading its target (2026-12-08), by Oracle's PROJECT import
// — as its own project, never into a named project or as standalone integrations (2026-12-15): the
// import-integration skill teaches that, and none of the states that came from reading the target.
test('import-integration skill, a .car: imported as its own project, the target is not read, the tool asks, the result is only what was sent and Oracle\'s answer', () => {
  const t = readFileSync(join(root, 'skills/import-integration/SKILL.md'), 'utf8');
  const car = t.slice(t.indexOf('### A project deployment archive'), t.indexOf('### Copy an integration'));
  for (const re of [/It is imported as a PROJECT — its own/, /never imported as standalone integrations\s+and never into a project the user names/, /The target is not read/, /The TOOL asks the user to approve the import — always/, /nothing read from the target/,
    /Accepted but not finished/, /do not send the archive again/]) assert.match(car, re);
  assert.doesNotMatch(car, /Refused without a question|partly new and partly there|whether each is new on the target|found on the target afterwards|marks as found|[Aa]dd or replace|as an add|as a replace/);
  assert.doesNotMatch(readFileSync(join(root, 'instructions.md'), 'utf8'), /add or replace is the user's choice/);
});

// DEBUG = a live run in the run panel, ANALYZE = a run that happened: both are the runs skill, the run
// panel has ONE home there, and "debug" with no run named suggests the panel instead of going to past runs.
test('the run panel lives in the runs skill only; debug = a live run, analyze = a past run, in the instructions, the index and the skill', () => {
  const read = (p) => readFileSync(join(root, p), 'utf8');
  const frontmatter = (t) => t.slice(0, t.indexOf('\n---', 4));
  const runs = read('skills/runs/SKILL.md'), projects = read('skills/projects/SKILL.md'), ins = read('instructions.md');
  // ONE home: the section, its rules and the tool name are in the runs skill and in no other
  assert.match(runs, /^## The run panel — run, test or debug live \(`oic_run_panel`\)$/m);
  const panel = runs.slice(runs.indexOf('## The run panel'), runs.indexOf('## Analyzing a run'));
  for (const re of [/The user runs it, never\s+you/, /Never call the integration yourself/, /Never report a run result you were not shown/, /Which version:\*\* the ACTIVATED one/,
    /On a refusal say why/, /not REST-triggered/, /Do not reopen it unasked/, /`get_instance_id`/, /Never search or\s+list runs to guess/, /only where the chat can show the panel/,
    /standalone or inside a project alike/, /offer past-run analysis — never substitute another way of running it/]) assert.match(panel, re);
  assert.equal(runs.split('`get_instance_id`').length - 1, 1, 'the panel rules are stated once in the skill');
  for (const f of walk(join(root, 'skills'))) if (!f.endsWith(join('runs', 'SKILL.md'))) assert.doesNotMatch(readFileSync(f, 'utf8'), /oic_run_panel|run form|get_instance_id/, relative(root, f));
  assert.doesNotMatch(projects, /Run or test an integration|RUNNING or TESTING/);
  // the two words, defined in the skill and in the instructions, with the rule for a debug that names no run
  for (const t of [runs, ins]) {
    assert.match(t, /\*\*DEBUG = a LIVE run\.\*\* The user runs the integration in the run panel NOW, then you analyse THAT run/);
    assert.match(t, /The\s+past cannot be debugged/);
    assert.match(t, /\*\*ANALYZE = a run that already HAPPENED\*\* — one the user names, or runs found with the run list/);
    assert.match(t, /\*\*"Debug <integration>" with no run named → SUGGEST the run panel; never go to its past runs on your own\.\*\*\s+ASK \(AskUserQuestion\): \*\*Open the run panel\*\* \(recommended[^)]*\) or\s+\*\*Analyze past runs\*\* — and wait/);
    assert.match(t, /offer past-run analysis/);
  }
  // triggers: the skill's description and its index line cover the panel AND past runs; projects names neither
  const desc = frontmatter(runs);
  for (const re of [/RUN, TEST or DEBUG an integration, or to ANALYZE its runs/, /DEBUG = a LIVE run/, /oic_run_panel/, /"debug it", "run it", "test it"/, /ANALYZE = a run that already happened/, /suggest the run panel, never its past runs on your own/]) assert.match(desc, re);
  const index = (name) => ins.split('\n').find((l) => l.startsWith(`- **${name}** — `));
  for (const re of [/RUNNING, TESTING or DEBUGGING an integration, and ANALYZING its runs/, /DEBUG = a live run/, /`oic_run_panel`/, /suggest the run panel, never its past runs on your own/, /ANALYZE = WHY a run that already happened/, /`get_instance_id`/]) assert.match(index('runs'), re);
  assert.doesNotMatch(index('projects'), /oic_run_panel|RUNNING or TESTING|side panel/);
  assert.doesNotMatch(frontmatter(projects), /oic_run_panel|RUNNING or TESTING|side panel/);
});

// THE LAYOUT — one home per subject, each skill named for what it holds: `projects` = the grouping only; what
// happens to an integration wherever it lives (standalone or in a project) is in the skill named for it. A
// section sits in exactly one skill, the index of instructions.md lists exactly the skill folders, and no text
// names a skill that does not exist.
const SECTION_HOME = {
  '## Discover': 'projects',
  '## Create a project — `oic_create_project`': 'projects',
  '## Who may work in a project — `oic_get_project_access`, `oic_update_project_access`': 'projects',
  '## Let other projects call an integration — `oic_set_integration_sharing`': 'projects',
  '## Copy existing integrations INTO a project — `oic_copy_integrations_to_project`': 'projects',
  '## Deployments: ONE archive for several integrations — `oic_create_deployment`, `oic_update_deployment`, `oic_export_deployment`': 'projects',
  '## Connections in a project': 'projects',
  '## Related (Oracle REST, not yet wrapped as tools)': 'projects',
  '## Clone an integration — `oic_clone_integration`': 'new-integration',
  '## Create a new, empty integration — `oic_create_integration`': 'new-integration',
  '# Events — `oic_create_event_type`, `oic_subscribe_event`': 'events',
  '## Import an UPLOADED archive into a tenant — `oic_import_integration`': 'import-integration',
  '### A project deployment archive (`.car`) — one handling, whatever its source': 'import-integration',
  '### Copy an integration from one instance to another — the same tool, another source': 'import-integration',
  '## Activate an integration — `oic_activate_integration`': 'activation',
  '## Deactivate an integration — `oic_deactivate_integration`': 'activation',
  '## Pause or stop a schedule — `oic_pause_schedule` / `oic_stop_schedule`': 'activation',
  '# Replace a connection of an integration — `oic_replace_connection`': 'replace-connection',
  '## The run panel — run, test or debug live (`oic_run_panel`)': 'runs',
};
test('layout: a skill folder per index line and back; every section in exactly one skill; projects holds only project sections; no text names a missing skill', () => {
  const dirs = readdirSync(join(root, 'skills')).filter((d) => statSync(join(root, 'skills', d)).isDirectory()).sort();
  const skill = Object.fromEntries(dirs.map((d) => [d, readFileSync(join(root, 'skills', d, 'SKILL.md'), 'utf8')]));
  for (const d of dirs) assert.match(skill[d], new RegExp(`^---\\nname: ${d}\\ndescription: Use [^\\n]+\\n---\\n`), `${d}: frontmatter name = its folder, one description line`);
  // the index: one line per skill folder, no line for anything else
  const ins = readFileSync(join(root, 'instructions.md'), 'utf8');
  const from = ins.indexOf('\n## Skills — ');
  const indexed = [...ins.slice(from, ins.indexOf('\n## ', from + 1)).matchAll(/^- \*\*([a-z-]+)\*\* — /gm)].map((m) => m[1]);
  assert.deepEqual([...indexed].sort(), dirs);
  assert.equal(new Set(indexed).size, indexed.length, 'one index line per skill');
  // every section has ONE home
  for (const [heading, home] of Object.entries(SECTION_HOME)) {
    assert.deepEqual(dirs.filter((d) => skill[d].split('\n').includes(heading)), [home], heading);
  }
  // projects = the grouping: its sections are these eight (a deployment is a project's own object), and no tool of an integration's own life is taught there
  assert.deepEqual(skill.projects.split('\n').filter((l) => /^#{2,} /.test(l)), Object.keys(SECTION_HOME).filter((h) => SECTION_HOME[h] === 'projects'));
  assert.doesNotMatch(skill.projects, /oic_create_integration|oic_create_event_type|oic_subscribe_event|oic_import_integration|oic_activate_integration|oic_set_tracing_level|oic_deactivate_integration|oic_replace_connection|oic_pause_schedule|oic_stop_schedule|oic_run_panel/);
  assert.doesNotMatch(ins.split('\n').find((l) => l.startsWith('- **projects** — ')), /CLONING|CREATING|EVENTS|importing|ACTIVATING|DEACTIVATING|REPLACING|PAUSING/);
  // a tool of a moved section is named in the headings of one skill only
  for (const tool of ['oic_clone_integration', 'oic_create_integration', 'oic_create_event_type', 'oic_import_integration', 'oic_activate_integration', 'oic_deactivate_integration', 'oic_replace_connection', 'oic_pause_schedule', 'oic_run_panel', 'oic_set_integration_sharing', 'oic_copy_integrations_to_project', 'oic_create_project', 'oic_get_project_access', 'oic_update_project_access', 'oic_create_deployment', 'oic_update_deployment', 'oic_export_deployment']) {
    assert.equal(dirs.filter((d) => skill[d].split('\n').some((l) => /^#{1,3} /.test(l) && l.includes(`\`${tool}\``))).length, 1, tool);
  }
  // no text names a skill that does not exist ("<name> skill", "see **<name>**")
  const GENERIC = new Set(['this', 'a', 'no', 'any', 'matching', 's']);
  const missing = [];
  for (const f of walk(root)) {
    const t = readFileSync(f, 'utf8');
    for (const m of t.matchAll(/(?:\*\*|`)?([A-Za-z][A-Za-z-]*)(?:\*\*|`)? skill\b/g)) if (!dirs.includes(m[1]) && !GENERIC.has(m[1].toLowerCase())) missing.push(`${relative(root, f)}: ${m[0]}`);
    for (const m of t.matchAll(/\bsee \*\*([a-z-]+)\*\*/g)) if (!dirs.includes(m[1])) missing.push(`${relative(root, f)}: ${m[0]}`);
  }
  assert.deepEqual(missing, []);
});

test('instructions tell the agent to load a tool schema before its first call', () => {
  const t = readFileSync(join(root, 'instructions.md'), 'utf8');
  assert.match(t, /ToolSearch/);
  assert.match(t, /select:/);
});
