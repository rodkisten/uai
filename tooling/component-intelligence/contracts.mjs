import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { scanProps } from "../../packages/component-scanner/props.mjs";

const provenance = JSON.parse(
  readFileSync("packages/ui/provenance.json", "utf8"),
);

const components = [...provenance]
  .sort((a, b) => a.component.localeCompare(b.component))
  .map((item) => ({
    name: item.component,
    ...scanProps(item.destination, readFileSync(item.destination, "utf8")),
  }));

const output =
  JSON.stringify(
    {
      schemaVersion: 1,
      analysis: "syntactic",
      components,
    },
    null,
    2,
  ) + "\n";

const path = "packages/ui/contracts.json";

const current = existsSync(path) ? readFileSync(path, "utf8") : "";

if (process.argv.includes("--check")) {
  if (current !== output) {
    console.error("STALE: component contracts");
    process.exitCode = 1;
  }
} else if (current !== output) {
  writeFileSync(path, output);
}

console.log(`CONTRACTS: ${components.length}`);
