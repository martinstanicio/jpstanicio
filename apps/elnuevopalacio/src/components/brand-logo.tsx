export type BrandLogoProps = {
  showSubtitle?: boolean
  subtitle?: string
}

/**
 * Compact square emblem for El Nuevo Palacio.
 */
export function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-md text-sm font-bold tracking-tight"
    >
      NP
    </span>
  )
}

/**
 * El Nuevo Palacio brand lockup used in the landing header, footer, and admin sidebar.
 */
export function BrandLogo({
  showSubtitle = true,
  subtitle = "Casa de Repuestos",
}: BrandLogoProps) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark />
      <span className="flex flex-col">
        <span className="text-foreground text-lg leading-none font-bold tracking-tight">
          El Nuevo Palacio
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
 * Compact emblem representing SP Racing inside the related-business card.
 */
export function RelatedWorkshopLogo() {
  return (
    <span
      aria-hidden="true"
      className="bg-secondary text-secondary-foreground flex size-10 shrink-0 items-center justify-center rounded-md border text-sm font-bold tracking-tight italic"
    >
      SP
    </span>
  )
}
