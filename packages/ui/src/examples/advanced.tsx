"use client";

import { useState } from "react";
import { CodeEditor } from "../components/code-editor";

export function CodeEditorExample() {
  const [value, setValue] = useState(
    'const theme = {\n  consumer: "x3",\n  mode: "dark",\n};',
  );

  return (
    <CodeEditor
      value={value}
      onChange={setValue}
      ariaLabel="Theme code example"
      toolbar
      lineWrapping
    />
  );
}
