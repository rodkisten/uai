export const componentColorTokens = [
  "uai-button-background",
  "uai-input-border",
] as const;

export const componentDimensionTokens = [
  "uai-button-height",
  "uai-button-radius",
  "uai-button-padding",
  "uai-input-height",
  "uai-input-radius",
  "uai-input-padding",
] as const;

type ComponentToken =
  | (typeof componentColorTokens)[number]
  | (typeof componentDimensionTokens)[number];

type ColorControl = {
  token: ComponentToken;
  label: string;
  type: "color";
  fallback: string;
};

type LengthControl = {
  token: ComponentToken;
  label: string;
  type: "length";
  fallback: string;
  min: number;
  max: number;
  unit: "px";
};

export type ComponentControl = ColorControl | LengthControl;

export const componentTokenRegistry = {
  button: [
    {
      token: "uai-button-height",
      label: "Height",
      type: "length",
      fallback: "var(--uai-control-height,2rem)",
      min: 24,
      max: 64,
      unit: "px",
    },
    {
      token: "uai-button-radius",
      label: "Radius",
      type: "length",
      fallback: "var(--radius-lg)",
      min: 0,
      max: 32,
      unit: "px",
    },
    {
      token: "uai-button-padding",
      label: "Horizontal padding",
      type: "length",
      fallback: "var(--uai-control-padding,0.625rem)",
      min: 0,
      max: 32,
      unit: "px",
    },
    {
      token: "uai-button-background",
      label: "Background",
      type: "color",
      fallback: "var(--primary)",
    },
  ],
  input: [
    {
      token: "uai-input-height",
      label: "Height",
      type: "length",
      fallback: "var(--uai-control-height,2rem)",
      min: 24,
      max: 64,
      unit: "px",
    },
    {
      token: "uai-input-radius",
      label: "Radius",
      type: "length",
      fallback: "var(--radius-lg)",
      min: 0,
      max: 32,
      unit: "px",
    },
    {
      token: "uai-input-padding",
      label: "Horizontal padding",
      type: "length",
      fallback: "0.625rem",
      min: 0,
      max: 32,
      unit: "px",
    },
    {
      token: "uai-input-border",
      label: "Border color",
      type: "color",
      fallback: "var(--input)",
    },
  ],
} as const satisfies Record<string, readonly ComponentControl[]>;
