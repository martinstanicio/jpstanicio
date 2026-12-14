export type BrandLogoProps = {
  showSubtitle?: boolean
  subtitle?: string
}

/**
 * Compact square emblem for SP Racing.
 */
export function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="bg-primary text-primary-foreground font-display flex size-9 shrink-0 items-center justify-center rounded-md text-lg font-bold tracking-tight italic"
    >
      SP
    </span>
  )
}

/**
 * SP Racing brand lockup used in the landing header, footer, and admin sidebar.
 */
export function BrandLogo({
  showSubtitle = true,
  subtitle = "Taller Mecánico",
}: BrandLogoProps) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark />
      <span className="flex flex-col">
        <span className="font-display text-foreground text-xl leading-none font-bold tracking-tight uppercase italic">
          SP Racing
        </span>
        {showSubtitle ? (
          <span className="text-muted-foreground hidden text-xs leading-tight sm:block">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  )
}

/**
 * Compact emblem representing El Nuevo Palacio inside the related-business card.
 */
export function RelatedElNuevoPalacioLogo() {
  return (
    <span
      aria-hidden="true"
      className="bg-secondary text-secondary-foreground flex size-10 shrink-0 items-center justify-center rounded-md border text-sm font-bold tracking-tight"
    >
      NP
    </span>
  )
}
