import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { ThemeDocument } from "./contract";
import { ThemeLoader } from "./loader";
import { mountTheme } from "./runtime";
import { startLiveTheme } from "./live-theme";

vi.mock("./loader");
vi.mock("./runtime");

const theme = {
  schemaVersion: 1,
  id: "x3",
  name: "X3",
  consumer: "x3",
  version: "0.1.0",
  styles: {
    light: {},
    dark: {},
  },
} satisfies ThemeDocument;

function setup() {
  const update = vi.fn();
  const dispose = vi.fn();
  const load = vi.fn();

  vi.mocked(mountTheme).mockReturnValue({
    update,
    dispose,
  });

  vi.mocked(ThemeLoader).mockImplementation(
    function () {
      return { load } as unknown as ThemeLoader;
    },
  );

  const listeners = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  vi.stubGlobal("window", {
    ...listeners,
    setInterval,
    clearInterval,
  });

  vi.stubGlobal("document", {
    ...listeners,
    visibilityState: "visible",
  });

  const options = {
    consumer: "x3" as const,
    target: {} as HTMLElement,
    fallback: theme,
    mode: vi.fn(() => "dark" as const),
  };

  return { options, update, dispose, load };
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("live theme", () => {
  it("mounts a verified remote theme", async () => {
    const { options, load } = setup();

    load.mockResolvedValue({
      source: "remote",
      theme,
    });

    const live = startLiveTheme(options);

    try {
      await live.refresh();

      expect(mountTheme).toHaveBeenCalledWith(
        options.target,
        theme,
        "dark",
      );

      expect(load).toHaveBeenCalledTimes(1);
    } finally {
      live.dispose();
    }
  });

  it("preserves native styling on initial failure", async () => {
    const { options, load } = setup();

    load.mockResolvedValue({
      source: "fallback",
      theme,
      error: "Unavailable",
    });

    const live = startLiveTheme(options);

    try {
      await live.refresh();

      expect(mountTheme).not.toHaveBeenCalled();
    } finally {
      live.dispose();
    }
  });

  it("applies new releases without remounting", async () => {
    const { options, load, update } = setup();

    const next = {
      ...theme,
      version: "0.1.1",
    };

    load
      .mockResolvedValueOnce({
        source: "remote",
        theme,
      })
      .mockResolvedValueOnce({
        source: "remote",
        theme: next,
      });

    const live = startLiveTheme(options);

    try {
      await live.refresh();
      await live.refresh();

      expect(mountTheme).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith(
        next,
        "dark",
      );
    } finally {
      live.dispose();
    }
  });

  it("keeps the last valid theme during outages", async () => {
    const { options, load, update } = setup();

    load
      .mockResolvedValueOnce({
        source: "remote",
        theme,
      })
      .mockResolvedValueOnce({
        source: "cache",
        theme,
        error: "Offline",
      });

    const live = startLiveTheme(options);

    try {
      await live.refresh();
      await live.refresh();

      expect(update).not.toHaveBeenCalled();
      expect(mountTheme).toHaveBeenCalledTimes(1);
    } finally {
      live.dispose();
    }
  });

  it("ignores responses after disposal", async () => {
    const { options, load } = setup();

    let resolve!: (value: unknown) => void;

    load.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );

    const live = startLiveTheme(options);
    const pending = live.refresh();

    live.dispose();

    resolve({
      source: "remote",
      theme,
    });

    await pending;

    expect(mountTheme).not.toHaveBeenCalled();
  });
});
