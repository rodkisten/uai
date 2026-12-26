import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Actions/Toggle Group",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "toggles",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
