import type { Story } from "../types/story";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@rodkisten/uai-ui";

export const Interactive: Story = () => (
  <Popover>
    <PopoverTrigger render={<Button />}>Open popover</PopoverTrigger>

    <PopoverContent>
      <div className="grid gap-2">
        <strong>Preferences</strong>
        <span className="text-muted-foreground">Shared overlay content</span>
      </div>
    </PopoverContent>
  </Popover>
);
