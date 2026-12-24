import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { candidatePath, createMapping, describeSource } from "./mapping.mjs";

const repository = resolve(process.argv[2]);
const sha = process.argv[3];
const report = resolve(process.argv[4]);

assert(/^[a-f0-9]{40}$/.test(sha));

function git(args) {
  return execFileSync("git", ["-C", repository, ...args], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
}

const paths = git(["ls-tree", "-r", "--name-only", sha])
  .split("\n")
  .filter(Boolean);

const provenance = JSON.parse(
  readFileSync("packages/ui/provenance.json", "utf8"),
);

function inspect(path) {
  const source = git(["show", `${sha}:${path}`]);

  return {
    path,
    sha,
    ...describeSource(source),
  };
}

function mapComponent(item) {
  const source = readFileSync(item.destination, "utf8");

  const candidates = paths
    .filter((path) => candidatePath(path, item.component))
    .map(inspect);

  return createMapping(item, source, candidates);
}

const mappings = provenance.map(mapComponent);

const counts = {};

for (const item of mappings) {
  counts[item.status] = (counts[item.status] ?? 0) + 1;
}

writeFileSync(
  join(report, "shadcn-mapping.json"),
  JSON.stringify(
    {
      schemaVersion: 1,
      upstream: "shadcn-ui/ui",
      sha,
      mappings,
      counts,
    },
    null,
    2,
  ) + "\n",
);

console.log(`MAPPINGS: ${mappings.length}`);

for (const [status, count] of Object.entries(counts)) {
  console.log(`${status.toUpperCase()}: ${count}`);
}
