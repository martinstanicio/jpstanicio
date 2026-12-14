"use client"

import * as React from "react"
import { MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@workspace/ui/components/button"

const emptySubscribe = () => () => {}

/**
 * Icon button toggling between light and dark color themes.
 */
function ThemeToggle({
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof Button>,
  "variant" | "size" | "onClick" | "children"
>) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  const isDark = mounted && resolvedTheme === "dark"
  const label = !mounted
    ? "Cambiar tema"
    : isDark
      ? "Cambiar a modo claro"
      : "Cambiar a modo oscuro"

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={label}
      className={className}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      {...props}
    >
      {isDark ? (
        <SunIcon aria-hidden="true" />
      ) : (
        <MoonIcon aria-hidden="true" />
      )}
    </Button>
  )
}

export { ThemeToggle }
