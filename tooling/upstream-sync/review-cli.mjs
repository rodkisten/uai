import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { reviewEntry } from "./review.mjs";

const report = resolve(process.argv[2]);

const plan = JSON.parse(readFileSync(join(report, "plan.json"), "utf8"));

const entries = plan.proposals.map(reviewEntry);

writeFileSync(
  join(report, "review.json"),
  JSON.stringify(
    {
      schemaVersion: 1,
      mode: "review-only",
      entries,
    },
    null,
    2,
  ) + "\n",
);

console.log(`REVIEW ENTRIES: ${entries.length}`);
