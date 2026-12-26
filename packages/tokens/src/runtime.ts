import { deriveShadowTokens } from "./shadows";
import {
  validateTheme,
  type ThemeDocument,
  type ThemeMode,
  type ThemePreference,
} from "./contract";

export type ThemeTarget = HTMLElement | ShadowRoot;

export interface ThemeHandle {
  update: (theme: ThemeDocument, mode: ThemeMode) => void;
  dispose: () => void;
}

interface PreviousProperty {
  value: string;
  priority: string;
}

const owners = new WeakMap<HTMLElement, object>();

function targetElement(target: ThemeTarget): HTMLElement {
  const element = "host" in target ? target.host : target;

  if (!("style" in element) || typeof element.style !== "object") {
    throw new Error("Theme target must have inline styles");
  }

  return element as HTMLElement;
}

export function resolveThemeMode(
  preference: ThemePreference,
  systemDark: boolean,
): ThemeMode {
  if (preference === "system") {
    return systemDark ? "dark" : "light";
  }

  return preference;
}

function restoreProperty(
  element: HTMLElement,
  name: string,
  previous: PreviousProperty,
) {
  if (previous.value) {
    element.style.setProperty(name, previous.value, previous.priority);
  } else {
    element.style.removeProperty(name);
  }
}

function restoreAttribute(
  element: HTMLElement,
  name: string,
  value: string | null,
) {
  if (value === null) {
    element.removeAttribute(name);
  } else {
    element.setAttribute(name, value);
  }
}

export function mountTheme(
  target: ThemeTarget,
  input: ThemeDocument,
  initialMode: ThemeMode,
): ThemeHandle {
  const initial = validateTheme(input);
  const element = targetElement(target);

  if (owners.has(element)) {
    throw new Error("Theme target already mounted");
  }

  const owner = {};
  const previous = new Map<string, PreviousProperty>();

  const attributes = new Map([
    ["data-uai-consumer", element.getAttribute("data-uai-consumer")],
    ["data-uai-theme", element.getAttribute("data-uai-theme")],
  ]);

  let disposed = false;

  function clearTokens() {
    for (const [name, value] of previous) {
      restoreProperty(element, name, value);
    }

    previous.clear();
  }

  function update(next: ThemeDocument, mode: ThemeMode) {
    if (disposed) {
      throw new Error("Theme handle disposed");
    }

    const theme = validateTheme(next);

    clearTokens();

    element.setAttribute("data-uai-consumer", theme.consumer);

    element.setAttribute("data-uai-theme", mode);

    for (const [name, value] of Object.entries({
      ...theme.styles[mode],
      ...deriveShadowTokens(theme.styles[mode]),
    })) {
      const property = `--${name}`;

      previous.set(property, {
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property),
      });

      element.style.setProperty(property, value);
    }
  }

  function dispose() {
    if (disposed) return;

    clearTokens();

    for (const [name, value] of attributes) {
      restoreAttribute(element, name, value);
    }

    disposed = true;

    if (owners.get(element) === owner) {
      owners.delete(element);
    }
  }

  owners.set(element, owner);

  try {
    update(initial, initialMode);
  } catch (error) {
    dispose();
    throw error;
  }

  return { update, dispose };
}
