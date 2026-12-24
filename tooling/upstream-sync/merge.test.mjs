import assert from "node:assert/strict";
import { test } from "node:test";

import { fingerprint, indexSource } from "./ast.mjs";

import { mergeThreeWay } from "./merge.mjs";

const base = `
export function Button() {
  return "base";
}

export function Input() {
  return "input";
}
`;

const local = `
export function Button() {
  return "local";
}

export function Input() {
  return "input";
}
`;

const upstream = `
export function Button() {
  return "base";
}

export function Input() {
  return "upstream";
}
`;

test("ignores indentation differences", () => {
  const formatted = base.replaceAll("  return", "\t\treturn");

  assert.equal(fingerprint(base), fingerprint(formatted));
});

test("ignores whitespace between tokens", () => {
  assert.equal(
    fingerprint("const value = 1;"),
    fingerprint("const   value=1 ;"),
  );
});

test("preserves meaningful string whitespace", () => {
  assert.notEqual(
    fingerprint('const value = "a b";'),
    fingerprint('const value = "ab";'),
  );
});

test("detects meaningful JSX changes", () => {
  assert.notEqual(
    fingerprint("const x = <div>A</div>;"),
    fingerprint("const x = <div>B</div>;"),
  );
});

test("preserves local-only changes", () => {
  const result = mergeThreeWay(base, local, base);

  assert.equal(result.status, "local-only");
  assert.equal(result.source, local);
});

test("accepts upstream-only changes", () => {
  const result = mergeThreeWay(base, base, upstream);

  assert.equal(result.status, "upstream-only");
  assert.equal(result.source, upstream);
});

test("merges independent declarations", () => {
  const result = mergeThreeWay(base, local, upstream);

  assert.equal(result.status, "merged");
  assert(result.source.includes('"local"'));
  assert(result.source.includes('"upstream"'));
});

test("detects overlapping declaration changes", () => {
  const conflicting = base.replace('"base"', '"different"');

  const result = mergeThreeWay(base, local, conflicting);

  assert.equal(result.status, "conflict");
  assert.equal(result.source, null);
  assert.equal(result.conflicts.length, 1);
});

test("rejects ambiguous declaration identities", () => {
  const source = `
import { a } from "package";
import { b } from "package";
`;

  const result = indexSource(source);

  assert.equal(result.issues.length, 1);
  assert.equal(result.issues[0].kind, "ambiguous-statement");
});

test("requires review for reordered declarations", () => {
  const reordered = `
export function Input() {
  return "upstream";
}

export function Button() {
  return "base";
}
`;

  const result = mergeThreeWay(base, local, reordered);

  assert.equal(result.status, "review-required");
  assert.equal(result.source, null);
});

test("requires review for concurrent additions", () => {
  const result = mergeThreeWay(base, local, upstream + "\nconst added = true;");

  assert.equal(result.status, "review-required");
});

test("rejects invalid syntax", () => {
  assert.throws(() => fingerprint("const = ;"), /Invalid syntax/);
});

test("merge is deterministic", () => {
  assert.deepEqual(
    mergeThreeWay(base, local, upstream),
    mergeThreeWay(base, local, upstream),
  );
});

test("merged result is stable when upstream is unchanged", () => {
  const first = mergeThreeWay(base, local, upstream);

  const second = mergeThreeWay(upstream, first.source, upstream);

  assert.equal(second.status, "local-only");
  assert.equal(second.source, first.source);
});
