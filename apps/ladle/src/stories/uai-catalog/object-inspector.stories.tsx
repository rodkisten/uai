import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Advanced/Object Inspector",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "object-inspector",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
