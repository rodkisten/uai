import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "./components/button";
import { Input } from "./components/input";

describe("density token integration", () => {
  it("uses control height token for default buttons", () => {
    const html = renderToStaticMarkup(<Button>Save</Button>);

    expect(html).toContain("--uai-control-height");
    expect(html).toContain("--uai-control-padding");
  });

  it("preserves explicit small button sizing", () => {
    const html = renderToStaticMarkup(<Button size="sm">Save</Button>);

    expect(html).toContain("h-7");
    expect(html).not.toContain("--uai-control-height");
  });

  it("uses control height token for inputs", () => {
    const html = renderToStaticMarkup(<Input aria-label="Name" />);

    expect(html).toContain("--uai-control-height");
  });
});
