import type {
  Consumer,
  ThemeDocument,
  ThemeMode,
} from "./contract";
import { ThemeLoader } from "./loader";
import {
  mountTheme,
  type ThemeHandle,
  type ThemeTarget,
} from "./runtime";

export interface LiveThemeOptions {
  consumer: Consumer;
  target: ThemeTarget;
  fallback: ThemeDocument;
  mode: () => ThemeMode;
  baseUrl?: string;
  intervalMs?: number;
  fetcher?: typeof fetch;
  onUpdate?: (theme: ThemeDocument) => void;
  onError?: (message: string) => void;
}

export interface LiveThemeHandle {
  refresh: () => Promise<void>;
  syncMode: () => void;
  dispose: () => void;
}

export function startLiveTheme(
  options: LiveThemeOptions,
): LiveThemeHandle {
  const loader = new ThemeLoader({
    consumer: options.consumer,
    fallback: options.fallback,
    baseUrl:
      options.baseUrl ?? "https://themes.migos.club",
    fetcher: options.fetcher,
  });

  let current: ThemeDocument | undefined;
  let handle: ThemeHandle | undefined;
  let pending: Promise<void> | undefined;
  let disposed = false;
  let appliedMode: ThemeMode | undefined;

  function apply(theme: ThemeDocument) {
    const mode = options.mode();

    if (
      current?.version === theme.version &&
      appliedMode === mode
    ) {
      return;
    }

    if (handle) {
      handle.update(theme, mode);
    } else {
      handle = mountTheme(options.target, theme, mode);
    }

    current = theme;
    appliedMode = mode;
    options.onUpdate?.(theme);
  }

  async function load() {
    try {
      const result = await loader.load();

      if (disposed) return;

      if (result.source === "remote") {
        apply(result.theme);
      } else if (result.error) {
        options.onError?.(result.error);
      }
    } catch (error) {
      if (!disposed) {
        options.onError?.(
          error instanceof Error
            ? error.message
            : "Theme refresh failed",
        );
      }
    }
  }

  function refresh(): Promise<void> {
    if (disposed) return Promise.resolve();

    if (!pending) {
      pending = load().finally(() => {
        pending = undefined;
      });
    }

    return pending;
  }

  function syncMode() {
    if (!disposed && current) {
      apply(current);
    }
  }

  function refreshVisible() {
    if (document.visibilityState === "visible") {
      syncMode();
      void refresh();
    }
  }

  const interval = window.setInterval(
    refreshVisible,
    Math.max(options.intervalMs ?? 60000, 15000),
  );

  window.addEventListener("focus", refreshVisible);

  document.addEventListener(
    "visibilitychange",
    refreshVisible,
  );

  void refresh();

  function dispose() {
    if (disposed) return;

    disposed = true;

    window.clearInterval(interval);

    window.removeEventListener(
      "focus",
      refreshVisible,
    );

    document.removeEventListener(
      "visibilitychange",
      refreshVisible,
    );

    handle?.dispose();
    handle = undefined;
  }

  return { refresh, syncMode, dispose };
}
