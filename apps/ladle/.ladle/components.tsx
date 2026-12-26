import type { GlobalProvider } from "../src/types/story";
import { useEffect, useState, type ReactNode } from "react";
import { UaiThemeScope, type UaiDensity } from "@rodkisten/uai-ui/provider";

import "../src/styles.css";

const storageKey = "uai:ladle:preview:v1";

const viewports = {
  fluid: "100%",
  mobile: "390px",
  tablet: "768px",
  desktop: "1280px",
} as const;

type Viewport = keyof typeof viewports;

interface Preferences {
  theme: "light" | "dark";
  density: UaiDensity;
  viewport: Viewport;
}

const defaults: Preferences = {
  theme: "dark",
  density: "comfortable",
  viewport: "fluid",
};

function readPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(storageKey);

    if (!raw) return defaults;

    const value = JSON.parse(raw);

    return {
      theme: value.theme === "light" ? "light" : "dark",
      density: value.density === "compact" ? "compact" : "comfortable",
      viewport: Object.hasOwn(viewports, value.viewport)
        ? value.viewport
        : "fluid",
    };
  } catch {
    return defaults;
  }
}

function Preview({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState(readPreferences);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs));
    } catch {
      // The preview remains usable without storage.
    }
  }, [prefs]);

  return (
    <UaiThemeScope
      mode={prefs.theme}
      density={prefs.density}
      className="min-h-screen min-w-0 bg-background text-foreground"
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-2 text-xs">
        <select
          aria-label="Theme"
          className="rounded-md border border-border bg-card p-2 text-card-foreground"
          value={prefs.theme}
          onChange={(event) =>
            setPrefs((old) => ({
              ...old,
              theme: event.target.value === "light" ? "light" : "dark",
            }))
          }
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>

        <select
          aria-label="Density"
          className="rounded-md border border-border bg-card p-2 text-card-foreground"
          value={prefs.density}
          onChange={(event) =>
            setPrefs((old) => ({
              ...old,
              density:
                event.target.value === "compact" ? "compact" : "comfortable",
            }))
          }
        >
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </select>

        <select
          aria-label="Viewport"
          className="rounded-md border border-border bg-card p-2 text-card-foreground"
          value={prefs.viewport}
          onChange={(event) =>
            setPrefs((old) => ({
              ...old,
              viewport: event.target.value as Viewport,
            }))
          }
        >
          <option value="fluid">Fluid</option>
          <option value="mobile">390</option>
          <option value="tablet">768</option>
          <option value="desktop">1280</option>
        </select>
      </div>

      <div className="min-w-0 overflow-x-auto p-2 sm:p-3">
        <main
          className="mx-auto min-h-64 rounded-lg border border-border p-3 sm:p-4"
          style={{
            width: viewports[prefs.viewport],
          }}
        >
          {children}
        </main>
      </div>
    </UaiThemeScope>
  );
}

export const Provider: GlobalProvider = ({ children }) => (
  <Preview>{children}</Preview>
);
