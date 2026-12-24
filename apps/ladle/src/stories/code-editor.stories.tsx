import { useState } from "react";

import { CodeEditor, type CodeEditorLanguage } from "@rodkisten/uai-ui";

const samples = {
  json: '{\n  "name": "UAI",\n  "enabled": true\n}',
  typescript: 'export const theme = "dark";',
  yaml: "theme: dark\ndensity: compact",
  javascript: 'const name = "UAI";',
  jsx: "<Button>Continue</Button>",
  tsx: "<Button disabled={false}>Continue</Button>",
  text: "UAI Component Intelligence",
} satisfies Record<CodeEditorLanguage, string>;

const languages = Object.keys(samples) as CodeEditorLanguage[];

export const Interactive = () => {
  const [language, setLanguage] = useState<CodeEditorLanguage>("json");

  const [value, setValue] = useState(samples.json);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [disabled, setDisabled] = useState(false);
  const [toolbar, setToolbar] = useState(true);
  const [lineWrapping, setLineWrapping] = useState(true);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="grid gap-1">
          Language
          <select
            className="rounded-lg border bg-card p-2"
            value={language}
            onChange={(event) => {
              const next = languages.find(
                (item) => item === event.target.value,
              );

              if (next) {
                setLanguage(next);
                setValue(samples[next]);
              }
            }}
          >
            {languages.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>

        <label className="grid gap-1">
          Theme
          <select
            className="rounded-lg border bg-card p-2"
            value={theme}
            onChange={(event) =>
              setTheme(event.target.value === "light" ? "light" : "dark")
            }
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={disabled}
            onChange={(event) => setDisabled(event.target.checked)}
          />
          Read only
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={toolbar}
            onChange={(event) => setToolbar(event.target.checked)}
          />
          Toolbar
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={lineWrapping}
            onChange={(event) => setLineWrapping(event.target.checked)}
          />
          Wrap
        </label>
      </div>

      <div className="min-w-0 overflow-hidden rounded-xl border">
        <CodeEditor
          value={value}
          onChange={setValue}
          language={language}
          theme={theme}
          disabled={disabled}
          toolbar={toolbar}
          lineWrapping={lineWrapping}
          ariaLabel="Interactive code editor"
        />
      </div>

      <div className="text-xs text-muted-foreground">
        {value.length} characters · {value.split("\n").length} lines
      </div>
    </div>
  );
};
