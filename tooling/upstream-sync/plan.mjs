import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { mergeThreeWay } from "./merge.mjs";

const directory = resolve(process.argv[2]);

const snapshots = JSON.parse(
  readFileSync(join(directory, "snapshots.json"), "utf8"),
);

function readSnapshots(item) {
  return {
    base: readFileSync(item.snapshots.base, "utf8"),
    local: readFileSync(item.snapshots.local, "utf8"),
    upstream: readFileSync(item.snapshots.upstream, "utf8"),
  };
}

function planComponent(item) {
  const sources = readSnapshots(item);

  const result = mergeThreeWay(sources.base, sources.local, sources.upstream);

  const proposal = {
    component: item.component,
    repository: item.repository,
    originalSha: item.originalSha,
    upstreamSha: item.upstreamSha,
    status: result.status,
    conflicts: result.conflicts,
    changes: result.changes ?? [],
    snapshots: item.snapshots,
    candidate: null,
  };

  if (result.source !== null && result.source !== sources.local) {
    const path = join(directory, "candidates", `${item.component}.tsx`);

    mkdirSync(join(directory, "candidates"), {
      recursive: true,
    });

    writeFileSync(path, result.source);

    proposal.candidate = path;
  }

  return proposal;
}

const proposals = snapshots.map(planComponent);

const counts = {};

for (const item of proposals) {
  counts[item.status] = (counts[item.status] ?? 0) + 1;
}

writeFileSync(
  join(directory, "plan.json"),
  JSON.stringify(
    {
      schemaVersion: 1,
      mode: "review-only",
      proposals,
      counts,
    },
    null,
    2,
  ) + "\n",
);

console.log(`PROPOSALS: ${proposals.length}`);

for (const [name, count] of Object.entries(counts)) {
  console.log(`${name.toUpperCase()}: ${count}`);
}

console.log("ACTIVE COMPONENT WRITES: 0");
