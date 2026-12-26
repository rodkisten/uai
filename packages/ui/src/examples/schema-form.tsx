"use client";

import { useState } from "react";

import { SchemaForm, ObjectInspector, type SchemaField } from "../index";

const fields: SchemaField[] = [
  {
    id: "name",
    label: "Project name",
    type: "string",
    required: true,
  },
  {
    id: "theme",
    label: "Theme",
    type: "choice",
    options: ["light", "dark", "system"],
  },
  {
    id: "enabled",
    label: "Enabled",
    type: "switch",
  },
  {
    id: "description",
    label: "Description",
    type: "textarea",
  },
];

export const SchemaFormExample = () => {
  const [values, setValues] = useState<Record<string, string>>({
    name: "UAI",
    theme: "dark",
    enabled: "true",
    description: "",
  });

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border p-4">
        <SchemaForm
          fields={fields}
          values={values}
          onChange={(id, value) =>
            setValues((current) => ({
              ...current,
              [id]: value,
            }))
          }
        />
      </div>
      <div className="grid content-start gap-3 rounded-xl border p-4">
        <h2 className="text-sm font-medium">Live values</h2>
        <ObjectInspector data={values} />
      </div>
    </div>
  );
};
