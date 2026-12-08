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

// A project deployment archive (.car) is sent without reading its target (2026-12-08): the projects skill
// teaches that, and none of the states that came from reading the target.
test('projects skill, a .car: the target is not read, add or replace is the user\'s, the tool asks, the result is only what was sent', () => {
  const t = readFileSync(join(root, 'skills/projects/SKILL.md'), 'utf8');
  const car = t.slice(t.indexOf('### A project deployment archive'), t.indexOf('### Copy an integration'));
  for (const re of [/The target is not read/, /Add or replace is the user's choice/, /otherwise ASK \(AskUserQuestion\)/, /The TOOL asks the user to approve the import — always/, /nothing about the target/]) assert.match(car, re);
  assert.doesNotMatch(car, /Refused without a question|partly new and partly there|whether each is new on the target|found on the target afterwards|marks as found/);
});

test('instructions tell the agent to load a tool schema before its first call', () => {
  const t = readFileSync(join(root, 'instructions.md'), 'utf8');
  assert.match(t, /ToolSearch/);
  assert.match(t, /select:/);
});
