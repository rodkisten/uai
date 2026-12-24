import {
  R2ThemeStorage,
  type R2ThemeBucket,
} from "@rodkisten/uai-tokens/r2-storage";

import { serveTheme } from "@rodkisten/uai-tokens/distribution";

export interface Env {
  THEMES: R2ThemeBucket;
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return serveTheme(request, new R2ThemeStorage(env.THEMES));
  },
};
