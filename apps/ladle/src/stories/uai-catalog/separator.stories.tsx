import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Layout/Separator",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "layout",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
