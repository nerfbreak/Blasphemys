"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { HugeiconsIcon } from "@hugeicons/react"
import { Sun01Icon, Moon01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from "@/components/ui/menu"

export function ModeToggle() {
  const { setTheme } = useTheme()

  return (
    <Menu>
      <MenuTrigger
        render={
          <Button variant="outline" size="icon" className="relative">
            <HugeiconsIcon icon={Sun01Icon} className="h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
            <HugeiconsIcon icon={Moon01Icon} className="absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
            <span className="sr-only">Toggle theme</span>
          </Button>
        }
      />
      <MenuPopup align="end">
        <MenuItem onClick={() => setTheme("light")}>
          Light
        </MenuItem>
        <MenuItem onClick={() => setTheme("dark")}>
          Dark
        </MenuItem>
        <MenuItem onClick={() => setTheme("system")}>
          System
        </MenuItem>
      </MenuPopup>
    </Menu>
  )
}
