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

test("supports variant-specific accessible icon fixtures", () => {
  const entry = {
    name: "button",
    components: ["Button"],
    variants: {
      size: ["default", "icon", "icon-sm"],
    },
  };

  const icon = {
    props: 'aria-label="Search"',
    children: '<SearchIcon aria-hidden="true" />',
  };

  const output = generateStory(entry, {
    ...fixture,
    imports: ['import { SearchIcon } from "lucide-react";'],
    variantOverrides: {
      size: {
        icon,
        "icon-sm": icon,
      },
    },
  });

  assert(output.includes("import { SearchIcon }"));
  assert(output.includes('size={"default"}>Preview</Button>'));

  for (const size of ["icon", "icon-sm"]) {
    assert(
      output.includes(
        `aria-label="Search" size={${JSON.stringify(size)}}>` +
          '<SearchIcon aria-hidden="true" /></Button>',
      ),
    );
  }
});
