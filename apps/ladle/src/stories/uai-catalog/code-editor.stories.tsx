import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Advanced/Code Editor",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "code-editor",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
