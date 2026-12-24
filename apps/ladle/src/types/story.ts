import type { ComponentType, ReactNode } from "react";

export type Story = ComponentType;

export type GlobalProvider = ComponentType<{
  children: ReactNode;
}>;
