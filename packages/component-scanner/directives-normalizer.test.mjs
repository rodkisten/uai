import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeClientDirective } from "../../tooling/component-import/directives.mjs";

const dependency = 'import { x } from "./x";';
const directive = '"use client";';
const canonical = [directive, "", dependency, ""].join("\n");

function normalize(source) {
  return normalizeClientDirective("test.tsx", source);
}

test("repairs parenthesized client directive", () => {
  assert.equal(normalize(dependency + '\n("use client");'), canonical);
});

test("repairs nested parentheses", () => {
  assert.equal(normalize(dependency + '\n(("use client"));'), canonical);
});

test("repairs misplaced string directive", () => {
  assert.equal(normalize(dependency + "\n" + directive), canonical);
});

test("preserves valid directive", () => {
  assert.equal(normalize(canonical), canonical);
});

test("does not introduce a client boundary", () => {
  assert.equal(normalize(dependency), dependency);
});

test("preserves ordinary string expressions", () => {
  const source = dependency + '\n("ordinary string");';

  assert.equal(normalize(source), source);
});

test("preserves executable statements", () => {
  const source = dependency + '\n("use client");\nx();';

  const output = normalize(source);

  assert(output.includes(dependency));
  assert(output.includes("x();"));
  assert(output.startsWith(directive));
});

test("normalization is idempotent", () => {
  const first = normalize(dependency + '\n("use client");');

  assert.equal(normalize(first), first);
});

test("normalizes trailing whitespace in repaired files", () => {
  const source = dependency + '\n("use client");\n\n  \n';

  assert.equal(normalize(source), canonical);
});

test("preserves already canonical files byte for byte", () => {
  const source = directive + "\n\n" + dependency;

  assert.equal(normalize(source), source);
});

test("repairs a standalone parenthesized directive", () => {
  assert.equal(normalize('("use client");'), directive + "\n");
});

test("preserves unrelated comments", () => {
  const source = "// Keep this comment\n" + dependency + '\n("use client");';

  const output = normalize(source);

  assert(output.includes("// Keep this comment"));
  assert(output.includes(dependency));
});

test("removes duplicate client directives", () => {
  const source = [directive, dependency, '("use client");'].join("\n");

  assert.equal(normalize(source), canonical);
});
