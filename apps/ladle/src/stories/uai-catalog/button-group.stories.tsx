import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Actions/Button Group",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "button-group",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
