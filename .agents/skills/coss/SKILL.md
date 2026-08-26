---
name: coss
description: Coss UI (`cosscom/coss`) design system and component primitives skill based on 53 Base UI primitives, Radix to Base UI migration rules, and Cal.com styling tokens. Use when creating, upgrading, styling, or refactoring UI components to Coss UI standards.
---

# Coss UI Skill (`cosscom/coss`)

Coss UI is a production-grade enterprise component library and design system built on top of **Base UI** primitives (`@base-ui-components/react`), styled with Tailwind CSS v4, and using the Cal.com design token architecture (`oklch` palette, standard typography, spacing, border radiuses, elevation, and animation).

## Core Principles

1. **Base UI Primitives First**: Coss UI is built natively on Base UI primitives instead of Radix UI.
2. **`render` Prop Pattern**: Base UI does not use `asChild`. Use the `render` prop (e.g. `render={<button />}` or `render={(props, state) => ...}`) for element composition and state inspection.
3. **Compound Structure**: Use dedicated parts such as `Dialog.Popup`, `Menu.Positioner`, `Menu.Popup`, `Popover.Positioner`, `Select.Positioner`, `Tooltip.Positioner`.
4. **Token Consistency**: All styling strictly adheres to Coss / Cal.com tokens (`bg-subtle`, `text-emphasis`, `border-default`, `rounded-md`, `gap-2`).
5. **Accessibility & Keyboard Nav**: Base UI built-in WAI-ARIA compliance, roving tabindex, focus management, and escape key handlers.

## Reference Guides

- [53 Base UI Primitives Guide](../../.opencode/skills/coss/references/base-ui-primitives.md)
- [Radix to Base UI Migration Rules](../../.opencode/skills/coss/references/radix-migration-rules.md)
- [Coss / Cal.com Styling Tokens](../../.opencode/skills/coss/references/styling-tokens.md)

## Quick Usage Example

```tsx
import { Dialog } from "@base-ui-components/react/dialog";
import { Button } from "@/components/ui/button";

export function CustomDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="default" />}>
        Open Dialog
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/50 transition-opacity" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface text-emphasis p-6 rounded-lg shadow-lg border border-default w-full max-w-md">
          <Dialog.Title className="text-lg font-semibold">Coss Dialog</Dialog.Title>
          <Dialog.Description className="text-sm text-subtle mt-2">
            Built using Base UI primitives with Coss UI tokens.
          </Dialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close render={<Button variant="outline" />}>
              Cancel
            </Dialog.Close>
            <Button variant="primary">Confirm</Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```
