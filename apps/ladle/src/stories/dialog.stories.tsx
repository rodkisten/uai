import type { Story } from "../types/story";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@rodkisten/uai-ui";

export const Interactive: Story = () => (
  <Dialog>
    <DialogTrigger render={<Button />}>Open dialog</DialogTrigger>

    <DialogContent>
      <DialogHeader>
        <DialogTitle>Shared dialog</DialogTitle>
        <DialogDescription>
          Rendered through the UAI portal provider.
        </DialogDescription>
      </DialogHeader>
    </DialogContent>
  </Dialog>
);
