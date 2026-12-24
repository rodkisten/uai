import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createCatalogEntry,
  generateStory,
  normalizeVariants,
} from "./index.mjs";

const source = `
const variants = cva("", {
  variants: {
    variant: {
      default: "",
      "outline": "",
    },
    size: {
      sm: "",
      lg: "",
    },
  },
});

export function Button() {
  return <button />;
}
`;

const fixture = {
  component: "Button",
  variants: ["variant", "size"],
  children: "Preview",
};

test("discovers exported components and CVA variants", () => {
  const entry = createCatalogEntry("button", source);

  assert.deepEqual(entry.components, ["Button"]);
  assert.deepEqual(entry.variants.variant, ["default", "outline"]);
  assert.deepEqual(entry.variants.size, ["sm", "lg"]);
});

test("normalizes quoted variant names", () => {
  assert.deepEqual(
    normalizeVariants({
      '"variant"': ['"outline"', "outline"],
    }),
    {
      variant: ["outline"],
    },
  );
});

test("generates real component previews", () => {
  const entry = createCatalogEntry("button", source);
  const output = generateStory(entry, fixture);

  assert(output.includes("import { Button }"));
  assert(output.includes('variant={"outline"}'));
  assert(output.includes('size={"lg"}'));
  assert(output.includes("Preview"));
});

test("does not generate unsupported variants", () => {
  const entry = createCatalogEntry("button", source);

  assert.equal(
    generateStory(entry, {
      ...fixture,
      variants: ["unknown"],
    }),
    null,
  );
});

test("rejects components that are not exported", () => {
  const entry = createCatalogEntry("button", source);

  assert.throws(
    () =>
      generateStory(entry, {
        ...fixture,
        component: "Unknown",
      }),
    /Component not exported/,
  );
});

test("generation is deterministic", () => {
  const entry = createCatalogEntry("button", source);

  assert.equal(generateStory(entry, fixture), generateStory(entry, fixture));
});

test("boolean variants use boolean JSX properties", () => {
  const entry = {
    name: "button",
    components: ["Button"],
    variants: {
      active: ["true", "false"],
    },
  };

  const output = generateStory(entry, {
    ...fixture,
    variants: ["active"],
  });

  assert(output.includes("active={true}"));
  assert(output.includes("active={false}"));
});
