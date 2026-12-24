import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "./components/button";
import { Input } from "./components/input";
import { cn } from "./lib/utils";
import { UaiProvider, useUai } from "./providers/uai-provider";

function DensityProbe() {
  const { density } = useUai();

  return createElement("span", null, density);
}

describe("UAI shared contracts", () => {
  it("merges conflicting Tailwind utilities", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("renders a button on the server", () => {
    const html = renderToStaticMarkup(<Button>Save</Button>);

    expect(html).toContain("Save");
    expect(html).toContain("<button");
  });

  it("renders a disabled button", () => {
    const html = renderToStaticMarkup(<Button disabled>Save</Button>);

    expect(html).toContain("disabled");
  });

  it("renders input accessibility attributes", () => {
    const html = renderToStaticMarkup(<Input aria-label="Search" />);

    expect(html).toContain('aria-label="Search"');
  });

  it("exposes provider density", () => {
    const html = renderToStaticMarkup(
      <UaiProvider density="compact">
        <DensityProbe />
      </UaiProvider>,
    );

    expect(html).toContain("compact");
  });
});
