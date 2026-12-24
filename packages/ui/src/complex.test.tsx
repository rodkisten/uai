import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FileTree } from "./components/file-tree";
import { ObjectInspector } from "./components/object-inspector";

describe("shared complex components", () => {
  it("renders a file tree with accessible group", () => {
    const html = renderToStaticMarkup(
      <FileTree
        nodes={[
          {
            name: "index.ts",
            path: "index.ts",
            folder: false,
            children: [],
          },
        ]}
      />,
    );

    expect(html).toContain("index.ts");
    expect(html).toContain('role="group"');
  });

  it("renders an object inspector", () => {
    const html = renderToStaticMarkup(
      <ObjectInspector
        data={{
          name: "UAI",
          enabled: true,
        }}
      />,
    );

    expect(html).toContain("name");
    expect(html).toContain("UAI");
  });
});
