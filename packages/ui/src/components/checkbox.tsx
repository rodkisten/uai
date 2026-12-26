import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn } from "cn";
import { CheckIcon, MinusIcon } from "lucide-react";

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "relative inline-flex size-[18px]",
        "shrink-0 items-center",
        "justify-center rounded-[5px]",
        "border border-input",
        "bg-transparent p-0",
        "cursor-pointer outline-none",
        "transition-colors touch-manipulation",
        "focus-visible:ring-2",
        "focus-visible:ring-ring",
        "data-disabled:opacity-50",
        "data-disabled:cursor-not-allowed",
        "data-checked:border-primary",
        "data-checked:bg-primary",
        "data-checked:text-primary-foreground",
        "data-indeterminate:border-primary",
        "data-indeterminate:bg-primary",
        "data-indeterminate:text-primary-foreground",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className={cn(
          "group/indicator grid",
          "place-items-center text-current",
        )}
      >
        <CheckIcon className="size-[14px] group-data-indeterminate/indicator:hidden" />
        <MinusIcon className="hidden size-[14px] group-data-indeterminate/indicator:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
