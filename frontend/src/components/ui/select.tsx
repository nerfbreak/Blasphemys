"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectOption {
  value: string;
  label?: React.ReactNode;
  disabled?: boolean;
}

interface SelectProps<T = any> extends Omit<SelectPrimitive.Root.Props<T>, "items"> {
  items?: any;
  onValueChange?: (value: any) => void;
  defaultValue?: any;
}

function Select<T = any>({
  items,
  children,
  onValueChange,
  value,
  defaultValue,
  ...props
}: SelectProps<T>) {
  // Extract items from children if items prop is not explicitly passed
  const extractedItems = React.useMemo(() => {
    if (items) return items;
    const list: SelectOption[] = [];
    const traverse = (nodes: React.ReactNode) => {
      React.Children.forEach(nodes, (node) => {
        if (!React.isValidElement(node)) return;
        const p = node.props as any;
        if (p?.value !== undefined) {
          list.push({
            value: String(p.value),
            label: p.children || p.value,
            disabled: p.disabled,
          });
        }
        if (p?.children) {
          traverse(p.children);
        }
      });
    };
    traverse(children);
    return list;
  }, [items, children]);

  return (
    <SelectPrimitive.Root
      items={extractedItems}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(val) => {
        onValueChange?.(val);
      }}
      data-slot="select"
      {...props}
    >
      {children}
    </SelectPrimitive.Root>
  );
}

function SelectTrigger({
  className,
  children,
  asChild = false,
  render,
  ...props
}: SelectPrimitive.Trigger.Props & { asChild?: boolean }) {
  if (asChild && React.isValidElement(children)) {
    return (
      <SelectPrimitive.Trigger
        data-slot="select-trigger"
        render={children as React.ReactElement}
        {...props}
      />
    );
  }

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      render={render}
      className={cn(
        "flex h-8 w-full items-center justify-between gap-2 rounded-none border border-input bg-background px-2.5 py-1 text-xs shadow-xs outline-none select-none transition-colors hover:bg-muted/40 focus:border-ring focus:ring-1 focus:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:truncate cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon render={<ChevronDown className="h-3.5 w-3.5 opacity-50 shrink-0" />} />
    </SelectPrimitive.Trigger>
  );
}

function SelectValue({
  className,
  placeholder,
  ...props
}: SelectPrimitive.Value.Props & { placeholder?: string }) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("truncate text-left text-xs font-mono text-foreground", className)}
      placeholder={placeholder}
      {...props}
    />
  );
}

function SelectPopup({
  className,
  children,
  align = "start",
  side = "bottom",
  sideOffset = 4,
  alignOffset = 0,
  alignItemWithTrigger = false,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        side={side}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
      >
        <SelectPrimitive.Popup
          data-slot="select-popup"
          className={cn(
            "z-50 max-h-72 min-w-[8rem] overflow-x-hidden overflow-y-auto rounded-none border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

const SelectContent = SelectPopup;

function SelectGroup({ ...props }: SelectPrimitive.Group.Props) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectGroupLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-group-label"
      className={cn("px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground", className)}
      {...props}
    />
  );
}

const SelectLabel = SelectGroupLabel;

interface SelectItemProps extends SelectPrimitive.Item.Props {
  value: string;
  className?: string;
  children?: React.ReactNode;
}

function SelectItem({
  className,
  children,
  value,
  ...props
}: SelectItemProps) {
  return (
    <SelectPrimitive.Item
      value={value}
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-none py-1.5 pl-2 pr-7 text-xs outline-none focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="truncate">
        {children || value}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="absolute right-2 flex size-3.5 items-center justify-center">
        <Check className="h-3.5 w-3.5" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("-mx-1 my-1 h-px bg-muted", className)}
      {...props}
    />
  );
}

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectPopup,
  SelectContent,
  SelectGroupLabel,
  SelectLabel,
  SelectItem,
  SelectSeparator,
};
