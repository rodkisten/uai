import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "cn";

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default";
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "relative inline-flex shrink-0",
        "items-center rounded-full",
        "border-0 p-[2px]",
        "cursor-pointer transition-colors",
        "outline-none touch-manipulation",
        "focus-visible:ring-2",
        "focus-visible:ring-ring",
        "data-disabled:opacity-50",
        "data-disabled:cursor-not-allowed",
        "data-checked:bg-primary",
        "data-unchecked:bg-input",
        size === "sm" ? "h-[16px] w-[28px]" : "h-[20px] w-[36px]",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block",
          "shrink-0 rounded-full",
          "bg-background shadow-sm",
          "transition-transform",
          "data-unchecked:translate-x-0",
          size === "sm"
            ? "size-[12px] data-checked:translate-x-[12px]"
            : "size-[16px] data-checked:translate-x-[16px]",
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
