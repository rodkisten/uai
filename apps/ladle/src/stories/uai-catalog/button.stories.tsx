import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Actions/Button",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "buttons",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
