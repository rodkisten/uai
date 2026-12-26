const iconPreview = {
  children: '<SearchIcon aria-hidden="true" />',
  props: 'aria-label="Search"',
};

const iconSizes = Object.fromEntries(
  ["icon", "icon-xs", "icon-sm", "icon-lg"].map((size) => [size, iconPreview]),
);

export const fixtures = {
  button: {
    component: "Button",
    variants: ["variant", "size"],
    children: "Preview",
    imports: ['import { SearchIcon } from "lucide-react";'],
    variantOverrides: {
      size: iconSizes,
    },
  },
  badge: {
    component: "Badge",
    variants: ["variant"],
    children: "Badge",
  },
  toggle: {
    component: "Toggle",
    variants: ["variant", "size"],
    children: "Toggle",
  },
};
