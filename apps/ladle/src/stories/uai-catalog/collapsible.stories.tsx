import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Navigation/Collapsible",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "navigation",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
