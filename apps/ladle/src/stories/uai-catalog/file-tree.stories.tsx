import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Advanced/File Tree",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "file-tree",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
