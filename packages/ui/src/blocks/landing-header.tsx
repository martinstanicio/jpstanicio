"use client"

import { Button } from "@workspace/ui/components/button"
import { Separator } from "@workspace/ui/components/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { ThemeToggle } from "@workspace/ui/components/theme-toggle"
import { Menu } from "lucide-react"
import { type ReactNode, useState } from "react"

export type LandingNavItem = {
  label: string
  href: string
}

export type LandingHeaderProps = {
  /** Brand lockup rendered on the left side of the top navigation bar. */
  brand: ReactNode
  /** In-page anchor navigation items. */
  navItems: readonly LandingNavItem[]
  /** Optional href for the brand link; defaults to `"/"`. */
  homeHref?: string
  /** Accessible title for the mobile navigation drawer. */
  mobileMenuTitle?: string
  /** Optional primary action rendered at the bottom of the mobile drawer. */
  mobileAction?: ReactNode
}

/**
 * Sticky public landing header adapted from Watermelon UI `navigation-1`,
 * using Base UI `Sheet`, `Button`, `Separator`, and `ThemeToggle`.
 */
export function LandingHeader({
  brand,
  navItems,
  homeHref = "/",
  mobileMenuTitle = "Menú",
  mobileAction,
}: LandingHeaderProps) {
  const [open, setOpen] = useState(false)

  return (
    <header className="bg-background/95 sticky top-0 z-40 w-full border-b backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <a
          href={homeHref}
          className="focus-visible:ring-ring flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-2"
        >
          {brand}
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-6 md:flex"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm px-1 py-1 text-sm font-medium transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Abrir menú de navegación"
                  />
                }
              >
                <Menu aria-hidden="true" />
              </SheetTrigger>

              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>{mobileMenuTitle}</SheetTitle>
                  <SheetDescription className="sr-only">
                    Secciones principales de la página
                  </SheetDescription>
                </SheetHeader>

                <Separator />

                <nav
                  aria-label="Navegación móvil"
                  className="flex flex-col gap-1 px-4"
                >
                  {navItems.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="text-foreground hover:bg-muted focus-visible:ring-ring rounded-md px-3 py-2.5 text-base font-medium transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>

                {mobileAction ? (
                  <div className="mt-auto flex flex-col gap-3 border-t p-4">
                    {mobileAction}
                  </div>
                ) : null}
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}
