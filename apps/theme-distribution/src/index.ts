import {
  R2ThemeStorage,
  type R2ThemeBucket,
} from "@rodkisten/uai-tokens/r2-storage";
import {
  serveTheme,
} from "@rodkisten/uai-tokens/distribution";
import { handlePublish } from "./publish";

export interface Env {
  THEMES: R2ThemeBucket;
  UAI_PUBLISH_SECRET?: string;
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const storage = new R2ThemeStorage(env.THEMES);

    if (
      new URL(request.url).pathname === "/_admin/publish"
    ) {
      return handlePublish(
        request,
        storage,
        env.UAI_PUBLISH_SECRET,
      );
    }

    return serveTheme(request, storage);
  },
};
