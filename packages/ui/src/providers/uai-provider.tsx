"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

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

export function useUai() {
  return useContext(UaiContext);
}

export function useUaiPortalContainer() {
  return useUai().portalContainer ?? undefined;
}
