import type { Story } from "../types/story";
import { Input } from "@rodkisten/uai-ui";

export const States: Story = () => (
  <div className="grid max-w-sm gap-4">
    <Input aria-label="Default" placeholder="Default" />
    <Input aria-label="Filled" defaultValue="Filled" />
    <Input aria-label="Disabled" disabled />
    <Input aria-label="Invalid" aria-invalid defaultValue="Invalid" />
  </div>
);
