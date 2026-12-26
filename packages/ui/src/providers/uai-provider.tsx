"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type UaiDensity = "compact" | "comfortable";

export type UaiPortalContainer = HTMLElement | ShadowRoot | null;

export interface UaiContextValue {
  portalContainer: UaiPortalContainer;
  density: UaiDensity;
}

export interface UaiProviderProps {
  children: ReactNode;
  portalContainer?: UaiPortalContainer;
  density?: UaiDensity;
}

const UaiContext = createContext<UaiContextValue>({
  portalContainer: null,
  density: "comfortable",
});

export function UaiProvider({
  children,
  portalContainer = null,
  density = "comfortable",
}: UaiProviderProps) {
  const value = useMemo(
    () => ({ portalContainer, density }),
    [portalContainer, density],
  );

  return <UaiContext.Provider value={value}>{children}</UaiContext.Provider>;
}

export interface UaiThemeScopeProps {
  children: ReactNode;
  mode: "light" | "dark";
  density?: UaiDensity;
  className?: string;
}

export function UaiThemeScope({
  children,
  mode,
  density,
  className,
}: UaiThemeScopeProps) {
  const parent = useUai();
  const resolvedDensity = density ?? parent.density;
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);

  return (
    <div
      data-uai-theme={mode}
      data-uai-density={resolvedDensity}
      className={className}
    >
      <UaiProvider density={resolvedDensity} portalContainer={portal}>
        {portal ? children : null}
        <div data-uai-portal-root ref={setPortal} />
      </UaiProvider>
    </div>
  );
}

export function useUai() {
  return useContext(UaiContext);
}

export function useUaiPortalContainer() {
  return useUai().portalContainer ?? undefined;
}
