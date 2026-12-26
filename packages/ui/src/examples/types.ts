import type { ComponentType } from "react";

export type ExampleCategory =
  | "actions"
  | "forms"
  | "navigation"
  | "feedback"
  | "layout"
  | "overlays"
  | "advanced";

export interface ExampleDefinition {
  id: string;
  title: string;
  category: ExampleCategory;
  components: readonly string[];
  render: ComponentType;
}
