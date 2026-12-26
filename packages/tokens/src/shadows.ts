import type { ThemeTokens } from "./contract";

const defaults = {
  "shadow-color": "#000000",
  "shadow-opacity": "0.1",
  "shadow-offset-x": "0px",
  "shadow-offset-y": "1px",
  "shadow-blur": "3px",
  "shadow-spread": "0px",
} as const;

export function deriveShadowTokens(
  tokens: ThemeTokens,
): Record<string, string> {
  const keys = Object.keys(defaults);

  if (!keys.some((key) => Object.hasOwn(tokens, key))) {
    return {};
  }

  const settings = { ...defaults, ...tokens };

  const x = settings["shadow-offset-x"];
  const y = settings["shadow-offset-y"];
  const blur = settings["shadow-blur"];
  const spread = settings["shadow-spread"];
  const opacity = Number(settings["shadow-opacity"]);
  const color = settings["shadow-color"];

  const layerColor = (multiplier: number) =>
    `color-mix(in srgb, ${color} ${Math.min(
      100,
      Math.max(0, opacity * multiplier * 100),
    )}%, transparent)`;

  const layer = (
    offsetY: string,
    layerBlur: string,
    layerSpread: string,
    multiplier = 1,
  ) => `${x} ${offsetY} ${layerBlur} ${layerSpread} ${layerColor(multiplier)}`;

  const first = layer(y, blur, spread);

  const second = (offsetY: string, layerBlur: string) =>
    layer(offsetY, layerBlur, `calc(${spread} - 1px)`);

  const small = `${first}, ${second("1px", "2px")}`;

  return {
    "shadow-2xs": layer(y, blur, spread, 0.5),
    "shadow-xs": layer(y, blur, spread, 0.5),
    "shadow-sm": small,
    shadow: small,
    "shadow-md": `${first}, ${second("2px", "4px")}`,
    "shadow-lg": `${first}, ${second("4px", "6px")}`,
    "shadow-xl": `${first}, ${second("8px", "10px")}`,
    "shadow-2xl": layer(y, blur, spread, 2.5),
  };
}
