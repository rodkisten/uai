import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Overlays/Dropdown Menu",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "overlays",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
