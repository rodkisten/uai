import assert from "node:assert/strict";
import test from "node:test";
import { scanComponent } from "./index.mjs";

test("extracts primitives, exports and variants", () => {
  const result = scanComponent(
    "button.tsx",
    `
      import { Button as Primitive } from "@base-ui/react/button";
      const styles = cva("", {
        variants: {
          size: { sm: "h-7", lg: "h-9" }
        }
      });
      export function Button({ size, disabled }) {
        return <Primitive disabled={disabled} />;
      }
    `,
  );

  assert.deepEqual(result.exports, ["Button"]);
  assert.deepEqual(result.props, ["disabled", "size"]);
  assert.deepEqual(result.variants.size, ["sm", "lg"]);
  assert.deepEqual(result.primitives, ["@base-ui/react/button"]);
});

test("detects portal dependencies and tokens", () => {
  const result = scanComponent(
    "popover.tsx",
    `
      export function Popover() {
        return <Portal
          container={getX3PortalContainer()}
          className="bg-[var(--popover)]"
        />;
      }
    `,
  );

  assert.deepEqual(result.portalCalls, ["getX3PortalContainer"]);
  assert.ok(result.tokens.includes("--popover"));
});

test("ignores formatting in AST fingerprint", () => {
  const first = scanComponent("a.tsx", "export function A(){return <div/>;}");

  const second = scanComponent(
    "a.tsx",
    "export function A() { return <div />; }",
  );

  assert.equal(first.astHash, second.astHash);
  assert.notEqual(first.sourceHash, second.sourceHash);
});

test("detects changed component behavior", () => {
  const first = scanComponent(
    "a.tsx",
    "export function A(){return <div hidden/>;}",
  );

  const second = scanComponent("a.tsx", "export function A(){return <div/>;}");

  assert.notEqual(first.astHash, second.astHash);
});

test("preserves named exports and declaration exports", () => {
  const result = scanComponent(
    "dialog.tsx",
    `
      import * as Dialog from "@radix-ui/react-dialog";
      const DialogRoot = Dialog.Root;
      export { DialogRoot as Root };
      export const DialogTitle = Dialog.Title;
    `,
  );

  assert.deepEqual(result.exports, ["DialogTitle", "Root"]);

  assert.deepEqual(result.primitives, ["@radix-ui/react-dialog"]);
});

test("extracts renamed destructured props", () => {
  const result = scanComponent(
    "button.tsx",
    `
      export function Button({
        disabled: isDisabled,
        variant = "default",
      }) {
        return <button disabled={isDisabled} />;
      }
    `,
  );

  assert.deepEqual(result.props, ["disabled", "variant"]);
});
