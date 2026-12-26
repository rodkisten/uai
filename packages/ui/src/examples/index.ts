import { FileTreeExample } from "./file-tree";
import { ObjectInspectorExample } from "./object-inspector";
import { SchemaFormExample } from "./schema-form";
import {
  BadgeExample,
  ButtonExample,
  ButtonGroupExample,
  ToggleExample,
} from "./actions";
import { InputExample, SelectionExample } from "./forms";
import { FeedbackExample, LayoutExample, NavigationExample } from "./layout";
import { OverlayExample } from "./overlays";
import { CodeEditorExample } from "./advanced";
import type { ExampleDefinition } from "./types";

export type { ExampleCategory, ExampleDefinition } from "./types";

export const examples: readonly ExampleDefinition[] = [
  {
    id: "buttons",
    title: "Buttons",
    category: "actions",
    components: ["button"],
    render: ButtonExample,
  },
  {
    id: "badges",
    title: "Badges",
    category: "feedback",
    components: ["badge"],
    render: BadgeExample,
  },
  {
    id: "button-group",
    title: "Button group",
    category: "actions",
    components: ["button-group"],
    render: ButtonGroupExample,
  },
  {
    id: "toggles",
    title: "Toggles",
    category: "actions",
    components: ["toggle", "toggle-group"],
    render: ToggleExample,
  },
  {
    id: "inputs",
    title: "Inputs and fields",
    category: "forms",
    components: ["input", "input-group", "textarea", "field"],
    render: InputExample,
  },
  {
    id: "selection",
    title: "Selection controls",
    category: "forms",
    components: [
      "checkbox",
      "label",
      "switch",
      "radio-group",
      "select",
      "slider",
    ],
    render: SelectionExample,
  },
  {
    id: "navigation",
    title: "Navigation",
    category: "navigation",
    components: ["breadcrumb", "tabs", "collapsible"],
    render: NavigationExample,
  },
  {
    id: "layout",
    title: "Layout and data",
    category: "layout",
    components: ["card", "item", "separator", "table"],
    render: LayoutExample,
  },
  {
    id: "feedback",
    title: "Feedback and loading",
    category: "feedback",
    components: ["progress", "spinner", "skeleton", "empty"],
    render: FeedbackExample,
  },
  {
    id: "overlays",
    title: "Portal and overlay controls",
    category: "overlays",
    components: [
      "dialog",
      "sheet",
      "popover",
      "dropdown-menu",
      "context-menu",
      "hover-card",
      "tooltip",
    ],
    render: OverlayExample,
  },
  {
    id: "code-editor",
    title: "CodeMirror editor",
    category: "advanced",
    components: ["code-editor"],
    render: CodeEditorExample,
  },

  {
    id: "file-tree",
    title: "File tree",
    category: "advanced",
    components: ["file-tree"],
    render: FileTreeExample,
  },

  {
    id: "object-inspector",
    title: "Object inspector",
    category: "advanced",
    components: ["object-inspector"],
    render: ObjectInspectorExample,
  },

  {
    id: "schema-form",
    title: "Schema form",
    category: "advanced",
    components: ["schema-form"],
    render: SchemaFormExample,
  },
];

export function searchExamples(
  query: string,
  category?: ExampleDefinition["category"],
) {
  const normalized = query.trim().toLowerCase();

  return examples.filter((example) => {
    if (category && example.category !== category) {
      return false;
    }

    return [
      example.id,
      example.title,
      example.category,
      ...example.components,
    ].some((value) => value.toLowerCase().includes(normalized));
  });
}
