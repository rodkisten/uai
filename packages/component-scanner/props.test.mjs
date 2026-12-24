import assert from "node:assert/strict";
import { test } from "node:test";

import { scanProps } from "./props.mjs";

const source = `
/** Button contract */
export interface ButtonProps {
  /** Visible label */
  label: string;
  disabled?: boolean;
  variant?: "default" | "outline";
}

export function Button({
  label,
  disabled = false,
  variant = "default",
}: ButtonProps) {
  return <button>{label}</button>;
}
`;

test("extracts exported property contracts", () => {
  const result = scanProps("button.tsx", source);

  assert.equal(result.contracts[0].name, "ButtonProps");
  assert.equal(result.contracts[0].properties.length, 3);
});

test("preserves required and optional properties", () => {
  const result = scanProps("button.tsx", source);
  const properties = result.contracts[0].properties;

  assert.equal(properties[0].required, true);
  assert.equal(properties[1].required, false);
});

test("extracts literal union options", () => {
  const result = scanProps("button.tsx", source);

  assert.deepEqual(result.contracts[0].properties[2].options, [
    "default",
    "outline",
  ]);
});

test("extracts destructuring defaults", () => {
  const result = scanProps("button.tsx", source);

  assert.deepEqual(result.components[0].defaults, {
    disabled: "false",
    variant: '"default"',
  });
});

test("preserves property documentation", () => {
  const result = scanProps("button.tsx", source);

  assert.equal(result.contracts[0].properties[0].description, "Visible label");
});

test("extracts type literal contracts", () => {
  const result = scanProps(
    "input.tsx",
    "export type InputProps = { value: string };",
  );

  assert.equal(result.contracts[0].properties[0].type, "string");
});
