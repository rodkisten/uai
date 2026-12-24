import { ObjectInspector } from "@rodkisten/uai-ui";

const data = {
  component: "Button",
  version: "0.1.0",
  variants: ["default", "outline", "ghost"],
  metadata: {
    package: "@rodkisten/uai-ui",
    primitive: "Base UI",
    accessible: true,
  },
  count: 37,
};

export const NestedObject = () => (
  <div className="max-w-lg rounded-lg border p-4">
    <ObjectInspector data={data} />
  </div>
);

export const Collections = () => (
  <div className="max-w-lg rounded-lg border p-4">
    <ObjectInspector
      data={{
        map: new Map([
          ["theme", "dark"],
          ["density", "compact"],
        ]),
        set: new Set(["button", "dialog"]),
        array: [1, true, null, "UAI"],
      }}
    />
  </div>
);
