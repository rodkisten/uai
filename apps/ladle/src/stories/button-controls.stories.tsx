import { useState } from "react";
import type { ComponentProps } from "react";

import { Button, Input } from "@rodkisten/uai-ui";

type ButtonProps = ComponentProps<typeof Button>;

const variants = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const satisfies readonly ButtonProps["variant"][];

const sizes = [
  "default",
  "xs",
  "sm",
  "lg",
  "icon",
  "icon-xs",
  "icon-sm",
  "icon-lg",
] as const satisfies readonly ButtonProps["size"][];

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <select
        className="h-9 rounded-lg border bg-card px-2"
        value={value}
        onChange={(event) => {
          const next = options.find((option) => option === event.target.value);

          if (next !== undefined) onChange(next);
        }}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export const Interactive = () => {
  const [variant, setVariant] = useState<(typeof variants)[number]>("default");

  const [size, setSize] = useState<(typeof sizes)[number]>("default");

  const [label, setLabel] = useState("Continue");
  const [disabled, setDisabled] = useState(false);
  const [clicks, setClicks] = useState(0);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
      <div className="grid min-h-64 place-items-center rounded-xl border bg-card p-6">
        <Button
          variant={variant}
          size={size}
          disabled={disabled}
          aria-label={label}
          onClick={() => setClicks((count) => count + 1)}
        >
          {size.startsWith("icon") ? "+" : label}
        </Button>
      </div>

      <div className="grid content-start gap-4 rounded-xl border p-4">
        <h2 className="font-medium">Properties</h2>

        <Choice
          label="Variant"
          value={variant}
          options={variants}
          onChange={setVariant}
        />

        <Choice label="Size" value={size} options={sizes} onChange={setSize} />

        <label className="grid gap-1 text-sm">
          Label
          <Input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={disabled}
            onChange={(event) => setDisabled(event.target.checked)}
          />
          Disabled
        </label>

        <div className="text-xs text-muted-foreground">
          Click events: {clicks}
        </div>

        <Button
          variant="outline"
          onClick={() => {
            setVariant("default");
            setSize("default");
            setLabel("Continue");
            setDisabled(false);
            setClicks(0);
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
};
