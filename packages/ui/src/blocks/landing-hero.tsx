import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

export type LandingHeroProps = {
  /** Optional eyebrow element rendered above the main heading. */
  eyebrow?: ReactNode
  /** Main page headline. */
  title: string
  /** Optional layout/display typography class applied to the `<h1>` element. */
  displayClassName?: string
  /** Supporting subheadline copy. */
  description: string
  /** Optional primary interactive slot (e.g. plate lookup card). */
  primarySlot?: ReactNode
  /** Optional CTA row below the primary slot or description. */
  actions?: ReactNode
  /** Hero visual media rendered on top on mobile and on the right on desktop. */
  media: ReactNode
}

/**
 * Split marketing hero adapted from Watermelon UI split hero/feature blocks,
 * placing media first on mobile and balanced in a 12-column grid on desktop.
 */
export function LandingHero({
  eyebrow,
  title,
  displayClassName,
  description,
  primarySlot,
  actions,
  media,
}: LandingHeroProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="bg-muted/40 w-full border-b"
    >
      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 px-4 py-10 md:py-16 lg:grid-cols-12 lg:gap-10">
        <div className="order-first lg:order-last lg:col-span-5">
          <div className="bg-card overflow-hidden rounded-xl border shadow-sm">
            {media}
          </div>
        </div>

        <div className="flex flex-col items-start gap-5 lg:col-span-7">
          {eyebrow}

          <div className="flex flex-col gap-3">
            <h1
              id="hero-heading"
              className={cn(
                "text-foreground text-4xl leading-none font-bold tracking-tight text-balance sm:text-5xl",
                displayClassName
              )}
            >
              {title}
            </h1>
            <p className="text-muted-foreground max-w-xl text-base leading-relaxed">
              {description}
            </p>
          </div>

          {primarySlot ? <div className="w-full">{primarySlot}</div> : null}

          {actions ? (
            <div className="flex flex-wrap items-center gap-3">{actions}</div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
