import assert from "node:assert/strict";
import { test } from "node:test";

import {
  candidatePath,
  createMapping,
  describeSource,
  mappingStatus,
  primitiveFamily,
  rankCandidate,
} from "./mapping.mjs";

const base = `
import { Button } from "@base-ui/react/button";
export { Button };
`;

const radix = `
import { Button } from "radix-ui";
export { Button };
`;

test("detects Base UI", () => {
  assert.equal(primitiveFamily(base), "base-ui");
});

test("detects consolidated Radix", () => {
  assert.equal(primitiveFamily(radix), "radix");
});

test("detects individual Radix packages", () => {
  assert.equal(
    primitiveFamily('import * as Dialog from "@radix-ui/react-dialog";'),
    "radix",
  );
});

test("detects mixed primitive families", () => {
  assert.equal(
    primitiveFamily(`
      import { Button } from "@base-ui/react/button";
      import { Dialog } from "radix-ui";
    `),
    "mixed",
  );
});

test("ignores comments containing import statements", () => {
  assert.equal(
    primitiveFamily(`
      // import { Button } from "radix-ui";
      const value = 1;
    `),
    "none",
  );
});

test("does not depend on import indentation", () => {
  assert.equal(
    primitiveFamily(`
      import
      {
        Button
      }
      from
      "@base-ui/react/button"
      ;
    `),
    "base-ui",
  );
});

test("rejects incompatible primitive family ranking", () => {
  assert.equal(rankCandidate(describeSource(base), describeSource(radix)), 1);
});

test("recognizes structurally identical components", () => {
  assert.equal(rankCandidate(describeSource(base), describeSource(base)), 3);
});

test("recognizes registry component paths", () => {
  assert(candidatePath("apps/v4/registry/base/ui/button.tsx", "button"));
});

test("excludes registry examples", () => {
  assert.equal(
    candidatePath("registry/examples/ui/button.tsx", "button"),
    false,
  );
});

test("excludes registry blocks", () => {
  assert.equal(candidatePath("registry/blocks/ui/button.tsx", "button"), false);
});

test("excludes unrelated component filenames", () => {
  assert.equal(candidatePath("registry/ui/button-group.tsx", "button"), false);
});

test("reports missing candidates", () => {
  assert.equal(mappingStatus([]), "unmapped");
});

test("structural match does not establish historical provenance", () => {
  const mapping = createMapping(
    {
      component: "button",
      repository: "mosaico",
      sha: "original",
      path: "components/button.tsx",
    },
    base,
    [
      {
        path: "registry/ui/button.tsx",
        ...describeSource(base),
      },
    ],
  );

  assert.equal(mapping.status, "structural-match");

  assert.equal(mapping.historicalProvenanceVerified, false);

  assert.equal(mapping.originalRepository, "mosaico");
});
