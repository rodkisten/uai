import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig(() => ({
  worker: {
    name: "uai-theme-distribution",
    compatibilityDate: "2026-12-24",
    entrypoint,
    workersDev: false,
    previewUrls: false,
    domains: [
      {
        hostname: "themes.migos.club",
        production: true,
        previews: false,
      },
    ],
    env: {
      THEMES: bindings.r2({
        name: "uai-themes",
      }),
    },
  },
}));
