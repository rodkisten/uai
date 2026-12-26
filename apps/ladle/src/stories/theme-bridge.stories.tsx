import { UaiProvider } from "@rodkisten/uai-ui/provider";
import { useEffect, useRef, useState } from "react";
import {
  Button,
  Badge,
  Card,
  CardContent,
  Input,
  Separator,
  Switch,
} from "@rodkisten/uai-ui";
import {
  consumers,
  type Consumer,
  type ThemeDocument,
  type ThemeMode,
} from "@rodkisten/uai-tokens/contract";
import { createConsumerTheme } from "@rodkisten/uai-tokens/presets";
import {
  applyEditorStyles,
  exportEditorStyles,
  nextThemeVersion,
} from "@rodkisten/uai-tokens/editor-bridge";
import { ThemeLoader } from "@rodkisten/uai-tokens/loader";
import { diffThemes } from "@rodkisten/uai-tokens/diff";
import { mountTheme } from "@rodkisten/uai-tokens/runtime";

const distribution = "https://themes.migos.club";

function Preview({ theme, mode }: { theme: ThemeDocument; mode: ThemeMode }) {
  const target = useRef<HTMLDivElement>(null);

  const [portal, setPortal] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!target.current) return;

    const handle = mountTheme(target.current, theme, mode);

    return () => handle.dispose();
  }, [theme, mode]);

  return (
    <div
      ref={target}
      className="rounded-xl border bg-background p-5 text-foreground"
    >
      <UaiProvider portalContainer={portal}>
        {portal ? (
          <Card>
            <CardContent className="grid gap-4 p-4">
              <div className="flex items-center justify-between">
                <Badge>{theme.consumer}</Badge>
                <Switch defaultChecked />
              </div>

              <Input
                aria-label="Preview input"
                placeholder="Search components"
              />

              <Separator />

              <div className="flex flex-wrap gap-2">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="ghost">Ghost</Button>
              </div>
            </CardContent>
          </Card>
        ) : null}
        <div data-uai-portal-root ref={setPortal} />
      </UaiProvider>
    </div>
  );
}

export function ThemeBridge() {
  const [consumer, setConsumer] = useState<Consumer>("ladle");

  const [mode, setMode] = useState<ThemeMode>("dark");

  const [baseline, setBaseline] = useState(() => createConsumerTheme("ladle"));

  const [draft, setDraft] = useState(baseline);

  const [status, setStatus] = useState("preset");

  const [loading, setLoading] = useState(false);

  const changes = diffThemes(baseline, draft);

  function selectConsumer(value: Consumer) {
    const preset = createConsumerTheme(value);

    setConsumer(value);
    setBaseline(preset);
    setDraft(preset);
    setStatus("preset");
  }

  function updateToken(token: "primary" | "radius", value: string) {
    const styles = exportEditorStyles(draft);

    styles[mode][token] = value;

    const result = applyEditorStyles(draft, styles);

    if (result.issues.length) {
      setStatus("Invalid token value");
      return;
    }

    setDraft(result.theme);
    setStatus("draft");
  }

  async function loadPublished() {
    setLoading(true);

    try {
      const loader = new ThemeLoader({
        baseUrl: distribution,
        consumer,
        fallback: createConsumerTheme(consumer),
      });

      const result = await loader.load();

      setBaseline(result.theme);
      setDraft(result.theme);
      setStatus(result.source);
    } catch {
      setStatus("Load failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-5 p-4">
      <header className="grid gap-1">
        <h1 className="text-xl font-semibold">UAI Theme Bridge</h1>
        <p className="text-sm text-muted-foreground">
          Real components. Versioned themes.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Consumer"
          className="rounded-md border bg-background p-2 text-sm"
          value={consumer}
          disabled={loading}
          onChange={(event) => selectConsumer(event.target.value as Consumer)}
        >
          {consumers.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>

        <select
          aria-label="Theme mode"
          className="rounded-md border bg-background p-2 text-sm"
          value={mode}
          onChange={(event) => setMode(event.target.value as ThemeMode)}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>

        <Button
          variant="outline"
          disabled={loading}
          onClick={() => void loadPublished()}
        >
          {loading ? "Loading..." : "Load published"}
        </Button>

        <Badge variant="secondary">{status}</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-[280px_1fr]">
        <Card>
          <CardContent className="grid gap-4 p-4">
            <label className="grid gap-2 text-sm">
              Primary color
              <input
                type="color"
                disabled={loading}
                value={
                  /^#[0-9a-f]{6}$/i.test(draft.styles[mode].primary ?? "")
                    ? draft.styles[mode].primary
                    : "#64748b"
                }
                onChange={(event) => updateToken("primary", event.target.value)}
              />
            </label>

            <label className="grid gap-2 text-sm">
              Radius
              <input
                type="range"
                min={0}
                max={24}
                disabled={loading}
                value={Math.min(
                  24,
                  Math.max(
                    0,
                    Number.parseFloat(draft.styles[mode].radius ?? "0.625rem") *
                      16,
                  ),
                )}
                onChange={(event) =>
                  updateToken("radius", `${Number(event.target.value) / 16}rem`)
                }
              />
            </label>

            <Separator />

            <div className="grid gap-1 text-sm">
              <span>Current: {baseline.version}</span>
              <span>Next: {nextThemeVersion(baseline.version)}</span>
              <span>Changes: {changes.length}</span>
            </div>

            <Button
              variant="outline"
              disabled={loading || changes.length === 0}
              onClick={() => {
                setDraft(baseline);
                setStatus("reset");
              }}
            >
              Reset draft
            </Button>
          </CardContent>
        </Card>

        <Preview theme={draft} mode={mode} />
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4">
          <h2 className="font-medium">Token changes</h2>

          {changes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No changes</p>
          ) : (
            changes.map((change) => (
              <div
                key={`${change.mode}:${change.token}`}
                className="grid gap-1 border-b pb-2 text-sm"
              >
                <span className="font-medium">
                  {change.mode} / {change.token}
                </span>
                <code className="break-all text-muted-foreground">
                  {change.previous ?? "unset"}
                  {" → "}
                  {change.next ?? "unset"}
                </code>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
