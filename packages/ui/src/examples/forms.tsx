"use client";

import { useId, useState } from "react";
import { Checkbox } from "../components/checkbox";
import { Field, FieldDescription, FieldLabel } from "../components/field";
import { Input } from "../components/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "../components/input-group";
import { Label } from "../components/label";
import { RadioGroup, RadioGroupItem } from "../components/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/select";
import { Slider } from "../components/slider";
import { Switch } from "../components/switch";
import { Textarea } from "../components/textarea";

export function InputExample() {
  const id = useId();

  return (
    <div className="grid gap-3">
      <Field>
        <FieldLabel htmlFor={id}>Email</FieldLabel>
        <Input id={id} type="email" placeholder="hello@example.com" />
        <FieldDescription>Your account email address.</FieldDescription>
      </Field>
      <Input
        aria-label="Invalid email"
        aria-invalid
        defaultValue="invalid-email"
      />
      <Input aria-label="Disabled input" disabled placeholder="Disabled" />
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Website" placeholder="example.com" />
      </InputGroup>
      <Textarea aria-label="Notes" placeholder="Write something..." />
    </div>
  );
}

export function SelectionExample() {
  const id = useId();

  const [enabled, setEnabled] = useState(true);

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2">
        <Checkbox id={`${id}-remember`} defaultChecked />
        <Label htmlFor={`${id}-remember`}>Remember preferences</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id={`${id}-notifications`}
          checked={enabled}
          onCheckedChange={setEnabled}
        />
        <Label htmlFor={`${id}-notifications`}>Notifications</Label>
      </div>
      <RadioGroup defaultValue="system" aria-label="Appearance">
        {["system", "light", "dark"].map((value) => (
          <div key={value} className="flex items-center gap-2">
            <RadioGroupItem id={`${id}-${value}`} value={value} />
            <Label htmlFor={`${id}-${value}`}>{value}</Label>
          </div>
        ))}
      </RadioGroup>
      <Select defaultValue="compact">
        <SelectTrigger aria-label="Density">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="compact">Compact</SelectItem>
          <SelectItem value="comfortable">Comfortable</SelectItem>
        </SelectContent>
      </Select>
      <Slider aria-label="Volume" defaultValue={[65]} max={100} step={1} />
    </div>
  );
}
