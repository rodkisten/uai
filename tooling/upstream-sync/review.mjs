import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { hash } from "./ast.mjs";

function file(name, path) {
  if (!path) return null;

  const contents = readFileSync(path, "utf8");

  return {
    name,
    contents,
    sha256: hash(contents),
  };
}

export function reviewEntry(proposal) {
  assert(/^[a-z0-9-]+$/.test(proposal.component));

  const name = `${proposal.component}.tsx`;

  return {
    id: proposal.component,
    status: proposal.status,
    originalSha: proposal.originalSha,
    upstreamSha: proposal.upstreamSha,
    files: {
      base: file(name, proposal.snapshots.base),
      local: file(name, proposal.snapshots.local),
      upstream: file(name, proposal.snapshots.upstream),
      candidate: file(name, proposal.candidate),
    },
    conflicts: proposal.conflicts,
    changes: proposal.changes,
    applyAllowed: false,
  };
}
