import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Advanced/Schema Form",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "schema-form",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
