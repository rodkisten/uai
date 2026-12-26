import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Forms/Radio Group",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "selection",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
