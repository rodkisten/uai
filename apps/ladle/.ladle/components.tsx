import type { GlobalProvider } from "../src/types/story";
import { useState, type ReactNode } from "react";
import { UaiProvider, type UaiDensity } from "@rodkisten/uai-ui/provider";

import "../src/styles.css";

function Preview({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  const [density, setDensity] = useState<UaiDensity>("comfortable");

  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState("fluid");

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

        <label className="flex items-center gap-2">
          Viewport
          <select
            className="rounded-md border border-border bg-card p-1"
            value={viewport}
            onChange={(event) => setViewport(event.target.value)}
          >
            <option value="fluid">Fluid</option>
            <option value="390px">Mobile · 390</option>
            <option value="768px">Tablet · 768</option>
            <option value="1280px">Desktop · 1280</option>
          </select>
        </label>
      </div>

      <UaiProvider density={density} portalContainer={portal}>
        <div className="overflow-x-auto p-3">
          <main
            className="mx-auto min-h-64 max-w-full rounded-lg border border-border p-4"
            style={{
              width: viewport === "fluid" ? "100%" : viewport,
              maxWidth: viewport === "fluid" ? "100%" : "none",
            }}
          >
            {children}
          </main>
        </div>

        <div ref={setPortal} />
      </UaiProvider>
    </div>
  );
}

export const Provider: GlobalProvider = ({ children }) => (
  <Preview>{children}</Preview>
);
