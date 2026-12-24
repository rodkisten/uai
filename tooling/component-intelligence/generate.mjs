import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  createCatalogEntry,
  generateStory,
  generatedHeader,
} from "@rodkisten/uai-story-generator";

import { fixtures } from "./fixtures.mjs";

const check = process.argv.includes("--check");
const directory = "packages/ui/src/components";

const provenance = JSON.parse(
  readFileSync("packages/ui/provenance.json", "utf8"),
);

const catalog = [];
let stories = 0;
let changed = 0;

function persist(path, content) {
  const current = existsSync(path) ? readFileSync(path, "utf8") : undefined;

  if (current === content) return;

  changed += 1;

  if (!check) {
    writeFileSync(path, content);
  } else {
    console.log(`STALE: ${path}`);
  }
}

function persistStory(path, content) {
  assert(
    path.endsWith(".stories.generated.tsx"),
    `Invalid generated story destination: ${path}`,
  );

  if (existsSync(path)) {
    assert(
      readFileSync(path, "utf8").startsWith(generatedHeader),
      `Refusing to overwrite manual story: ${path}`,
    );
  }

  persist(path, content);
}

function processComponent(item) {
  const name = item.component;

  const source = readFileSync(join(directory, `${name}.tsx`), "utf8");

  const entry = createCatalogEntry(name, source);
  const fixture = fixtures[name];

  const story = fixture ? generateStory(entry, fixture) : null;

  if (story) {
    persistStory(join(directory, `${name}.stories.generated.tsx`), story);

    stories += 1;
  }

  return {
    ...entry,
    provenance: {
      repository: item.repository ?? item.project,
      sha: item.sha,
      path: item.path,
    },
    storyStatus: story ? "generated" : "fixture-required",
  };
}

const ordered = [...provenance].sort((a, b) =>
  a.component.localeCompare(b.component),
);

for (const item of ordered) {
  catalog.push(processComponent(item));
}

persist(
  "packages/ui/catalog.json",
  JSON.stringify(
    {
      schemaVersion: 1,
      components: catalog,
    },
    null,
    2,
  ) + "\n",
);

const entries = catalog.filter((entry) => entry.storyStatus === "generated");

const manifest = [
  generatedHeader,
  ...entries.map(
    (entry) =>
      `export { VariantMatrix as ${entry.name.replace(
        /-/g,
        "_",
      )} } from "@rodkisten/uai-ui/stories/${entry.name}";`,
  ),
  "",
].join("\n");

persist("apps/ladle/src/stories/generated.stories.tsx", manifest);

console.log(`CATALOG: ${catalog.length}`);
console.log(`GENERATED STORIES: ${stories}`);
console.log(`CHANGED FILES: ${changed}`);

if (check && changed) {
  process.exitCode = 1;
}
