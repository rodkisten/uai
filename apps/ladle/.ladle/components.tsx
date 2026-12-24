import type { GlobalProvider } from "../src/types/story";
import { useState, type ReactNode } from "react";
import { UaiProvider, type UaiDensity } from "@rodkisten/uai-ui/provider";

import "../src/styles.css";

function Preview({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  const [density, setDensity] = useState<UaiDensity>("comfortable");

  const [portal, setPortal] = useState<HTMLDivElement | null>(null);

  return (
    <div
      data-uai-theme={theme}
      data-uai-density={density}
      className="min-h-screen bg-background text-foreground"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-border p-3 text-sm">
        <label className="flex items-center gap-2">
          Theme
          <select
            className="rounded-md border border-border bg-card p-1"
            value={theme}
            onChange={(event) =>
              setTheme(event.target.value === "light" ? "light" : "dark")
            }
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>

        <label className="flex items-center gap-2">
          Density
          <select
            className="rounded-md border border-border bg-card p-1"
            value={density}
            onChange={(event) =>
              setDensity(
                event.target.value === "compact" ? "compact" : "comfortable",
              )
            }
          >
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </label>
      </div>

      <UaiProvider density={density} portalContainer={portal}>
        <main className="p-6">{children}</main>
        <div ref={setPortal} />
      </UaiProvider>
    </div>
  );
}

export const Provider: GlobalProvider = ({ children }) => (
  <Preview>{children}</Preview>
);
