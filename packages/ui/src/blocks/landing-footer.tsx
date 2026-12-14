import { Separator } from "@workspace/ui/components/separator"
import type { ReactNode } from "react"

export type LandingFooterLink = {
  label: string
  href: string
  external?: boolean
}

export type LandingFooterProps = {
  /** Compact brand emblem rendered at the left of the footer. */
  brandLogo: ReactNode
  /** Brand title line (e.g. `"SP Racing · Taller Mecánico"`). */
  brandTitle: string
  /** Optional single-line contact summary (e.g. address · phone). */
  contactLine?: string | null
  /** Navigation, sibling business, and staff access links. */
  links: readonly LandingFooterLink[]
  /** Copyright notice. */
  copyright: string
}

/**
 * Minimal public landing footer adapted from Watermelon UI `footer-4` / `footer-5`
 * bottom bar, composed with `@workspace/ui/components/separator`.
 */
export function LandingFooter({
  brandLogo,
  brandTitle,
  contactLine,
  links,
  copyright,
}: LandingFooterProps) {
  return (
    <footer className="bg-background w-full">
      <div className="mx-auto w-full max-w-5xl px-4">
        <Separator />

        <div className="flex flex-col items-start justify-between gap-6 py-8 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            {brandLogo}
            <div className="flex flex-col gap-0.5">
              <p className="text-foreground text-sm font-semibold tracking-tight">
                {brandTitle}
              </p>
              {contactLine ? (
                <p className="text-muted-foreground text-xs">{contactLine}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {links.map((link) => (
              <a
                key={`${link.href}-${link.label}`}
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noopener noreferrer" : undefined}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm text-xs transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
              >
                {link.label}
              </a>
            ))}

            <p className="text-muted-foreground text-xs">{copyright}</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
