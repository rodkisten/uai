import { type Consumer, type ThemeDocument } from "./contract";

const accents: Record<Consumer, string> = {
  mosaico: "#6366f1",
  x3: "#3b82f6",
  jardim: "#f97316",
  orb: "#8b5cf6",
  userscripts: "#14b8a6",
  ladle: "#64748b",
};

export function createConsumerTheme(consumer: Consumer): ThemeDocument {
  const primary = accents[consumer];

  return {
    schemaVersion: 1,
    id: `${consumer}-default`,
    name: `${consumer} default`,
    version: "0.1.0",
    consumer,
    styles: {
      light: {
        background: "#ffffff",
        foreground: "#18181b",
        primary,
        "primary-foreground": "#ffffff",
        radius: "0.625rem",
      },
      dark: {
        background: "#18181b",
        foreground: "#fafafa",
        primary,
        "primary-foreground": "#ffffff",
        radius: "0.625rem",
      },
    },
  };
}
