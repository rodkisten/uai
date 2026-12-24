import assert from "node:assert/strict";
import { basename } from "node:path";

import { fingerprint, hash, parse } from "./ast.mjs";

export function primitiveFamily(source) {
  const ast = parse(source);

  const modules = ast.statements
    .map((node) => node.moduleSpecifier?.text)
    .filter(Boolean);

  const base = modules.some((name) => name.startsWith("@base-ui/"));

  const radix = modules.some(
    (name) => name === "radix-ui" || name.startsWith("@radix-ui/"),
  );

  if (base && radix) return "mixed";
  if (base) return "base-ui";
  if (radix) return "radix";

  return "none";
}

export function candidatePath(path, component) {
  const parts = path.split("/");

  return (
    basename(path) === `${component}.tsx` &&
    parts.includes("registry") &&
    parts.includes("ui") &&
    !parts.includes("examples") &&
    !parts.includes("blocks")
  );
}

export function describeSource(source) {
  return {
    family: primitiveFamily(source),
    fingerprint: fingerprint(source),
    hash: hash(source),
  };
}

export function rankCandidate(local, upstream) {
  if (local.fingerprint === upstream.fingerprint) {
    return 3;
  }

  if (local.family === upstream.family) {
    return 2;
  }

  return 1;
}

export function mappingStatus(candidates) {
  if (!candidates.length) return "unmapped";

  if (candidates.some((item) => item.rank === 3)) {
    return "structural-match";
  }

  if (candidates.some((item) => item.rank === 2)) {
    return "candidate-review";
  }

  return "incompatible-family";
}

export function createMapping(item, source, candidates) {
  assert(item.component);

  const local = describeSource(source);

  const ranked = candidates
    .map((candidate) => ({
      ...candidate,
      rank: rankCandidate(local, candidate),
    }))
    .sort(
      (left, right) =>
        right.rank - left.rank || left.path.localeCompare(right.path),
    );

  return {
    component: item.component,
    localFamily: local.family,
    originalRepository: item.repository,
    originalSha: item.sha,
    originalPath: item.path,
    status: mappingStatus(ranked),
    historicalProvenanceVerified: false,
    candidates: ranked,
  };
}
