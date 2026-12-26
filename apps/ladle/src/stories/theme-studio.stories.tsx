import { UaiProvider } from "@rodkisten/uai-ui/provider";
import { useEffect, useMemo, useState } from "react";

import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Separator,
  Switch,
} from "@rodkisten/uai-ui";

import {
  compileThemeStylesheet,
  consumers,
  createConsumerTheme,
  mountTheme,
  type Consumer,
  type ThemeMode,
} from "@rodkisten/uai-tokens";

interface ColorControlProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function ColorControl({ label, value, onChange }: ColorControlProps) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      {label}
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs">{value}</span>
        <input
          type="color"
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="size-9 rounded-md border border-border bg-transparent"
        />
      </div>
    </label>
  );
}

function ComponentPreview() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
      </div>

      <Separator />

      <div className="flex flex-wrap gap-2">
        <Badge>Published</Badge>
        <Badge variant="secondary">Draft</Badge>
        <Badge variant="outline">v0.1.0</Badge>
      </div>

      <Input placeholder="Search components..." />

      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="font-medium">Component settings</div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Enable notifications
            </span>
            <Switch aria-label="Enable notifications" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function ThemeStudio() {
  const [consumer, setConsumer] = useState<Consumer>("jardim");

  const [mode, setMode] = useState<ThemeMode>("dark");

  const [primary, setPrimary] = useState("#f97316");
  const [background, setBackground] = useState("#18181b");
  const [foreground, setForeground] = useState("#fafafa");
  const [radius, setRadius] = useState(10);

  const [target, setTarget] = useState<HTMLDivElement | null>(null);

  const [portal, setPortal] = useState<HTMLDivElement | null>(null);

  const theme = useMemo(() => {
    const preset = createConsumerTheme(consumer);

    return {
      ...preset,
      styles: {
        ...preset.styles,
        [mode]: {
          ...preset.styles[mode],
          primary,
          background,
          foreground,
          radius: `${radius}px`,
        },
      },
    };
  }, [consumer, mode, primary, background, foreground, radius]);

  useEffect(() => {
    if (!target) return;

    const handle = mountTheme(target, theme, mode);

    return () => handle.dispose();
  }, [target, theme, mode]);

  function selectPreset(next: Consumer, nextMode: ThemeMode) {
    const preset = createConsumerTheme(next).styles[nextMode];

    setConsumer(next);
    setMode(nextMode);
    setPrimary(preset.primary ?? "#64748b");
    setBackground(preset.background ?? "#18181b");
    setForeground(preset.foreground ?? "#fafafa");
    setRadius(10);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="space-y-4 rounded-xl border border-border p-4">
        <div>
          <h2 className="font-semibold">UAI Theme Studio</h2>
          <p className="text-xs text-muted-foreground">Scoped theme preview</p>
        </div>

        <label className="block space-y-1 text-sm">
          <span>Consumer</span>
          <select
            className="w-full rounded-md border border-border bg-card p-2"
            value={consumer}
            onChange={(event) =>
              selectPreset(event.target.value as Consumer, mode)
            }
          >
            {consumers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex gap-2">
          {(["light", "dark"] as const).map((value) => (
            <Button
              key={value}
              variant={mode === value ? "default" : "outline"}
              onClick={() => selectPreset(consumer, value)}
            >
              {value}
            </Button>
          ))}
        </div>

        <Separator />

        <ColorControl label="Primary" value={primary} onChange={setPrimary} />

        <ColorControl
          label="Background"
          value={background}
          onChange={setBackground}
        />

        <ColorControl
          label="Foreground"
          value={foreground}
          onChange={setForeground}
        />

        <label className="block space-y-2 text-sm">
          <span>Radius: {radius}px</span>
          <input
            type="range"
            min={0}
            max={24}
            value={radius}
            onChange={(event) => setRadius(Number(event.target.value))}
            className="w-full"
          />
        </label>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => selectPreset(consumer, mode)}
        >
          Reset preset
        </Button>
      </aside>

      <main className="min-w-0 space-y-4">
        <div
          ref={setTarget}
          className="rounded-xl border border-border bg-background p-4 text-foreground"
        >
          <UaiProvider portalContainer={portal}>
            {portal ? <ComponentPreview /> : null}
            <div data-uai-portal-root ref={setPortal} />
          </UaiProvider>
        </div>

        <details className="rounded-xl border border-border p-3">
          <summary className="cursor-pointer text-sm">Export CSS</summary>
          <pre className="mt-3 overflow-auto text-xs">
            {compileThemeStylesheet(theme)}
          </pre>
        </details>
      </main>
    </div>
  );
}
