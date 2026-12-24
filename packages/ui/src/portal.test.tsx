import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { UaiProvider, useUaiPortalContainer } from "./providers/uai-provider";

function Probe() {
  const container = useUaiPortalContainer();

  return <span>{container === undefined ? "default" : "custom"}</span>;
}

describe("UAI portal context", () => {
  it("falls back to the primitive default container", () => {
    expect(renderToStaticMarkup(<Probe />)).toContain("default");
  });

  it("supports an explicit null container", () => {
    expect(
      renderToStaticMarkup(
        <UaiProvider portalContainer={null}>
          <Probe />
        </UaiProvider>,
      ),
    ).toContain("default");
  });

  it("preserves the supplied portal container", () => {
    const container = {} as HTMLElement;

    expect(
      renderToStaticMarkup(
        <UaiProvider portalContainer={container}>
          <Probe />
        </UaiProvider>,
      ),
    ).toContain("custom");
  });
});
