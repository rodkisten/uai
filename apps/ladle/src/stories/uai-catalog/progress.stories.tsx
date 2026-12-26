import { examples } from "@rodkisten/uai-ui/examples";

export default {
  title: "Components/Feedback/Progress",
};

export const Overview = () => {
  const example = examples.find(
    (item) => item.id === "feedback",
  );

  if (!example) return null;

  const Example = example.render;

  return <Example />;
};
