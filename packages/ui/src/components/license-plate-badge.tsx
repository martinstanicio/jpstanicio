import * as React from "react"
import {
  formatPlateDisplay,
  getPlateFormat,
  normalizePlate,
} from "@workspace/core"
import { type VariantProps, cva } from "class-variance-authority"

import { cn } from "@workspace/ui/lib/utils"

const licensePlateBadgeVariants = cva(
  "border-border inline-flex shrink-0 flex-col overflow-hidden rounded-md border font-mono font-bold tracking-widest uppercase shadow-xs select-none",
  {
    variants: {
      plateStyle: {
        mercosur: "bg-plate-light text-plate-light-foreground",
        old: "bg-plate-classic text-plate-classic-foreground",
        unknown: "bg-muted text-foreground",
      },
      size: {
        sm: "text-xs",
        md: "text-sm",
        lg: "text-lg",
      },
    },
    defaultVariants: {
      plateStyle: "unknown",
      size: "md",
    },
  }
)

const plateBandVariants = cva("bg-plate-band w-full", {
  variants: {
    size: {
      sm: "h-1",
      md: "h-1.5",
      lg: "h-2",
    },
  },
  defaultVariants: {
    size: "md",
  },
})

const plateTextVariants = cva(
  "inline-flex items-center justify-center leading-none",
  {
    variants: {
      size: {
        sm: "px-2 py-1",
        md: "px-2.5 py-1.5",
        lg: "px-4 py-2",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

type LicensePlateBadgeProps = Omit<React.ComponentProps<"span">, "children"> & {
  plate: string
  size?: VariantProps<typeof licensePlateBadgeVariants>["size"]
}

/**
 * Renders an Argentine vehicle license plate badge in Mercosur (`AB 123 CD`)
 * or classic (`ABC 123`) format using semantic design tokens.
 */
function LicensePlateBadge({
  plate,
  size = "md",
  className,
  ...props
}: LicensePlateBadgeProps) {
  const normalized = normalizePlate(plate)
  const format = getPlateFormat(normalized)
  const display = format ? formatPlateDisplay(normalized) : plate.trim()
  const plateStyle = format ?? "unknown"

  const ariaLabel =
    format === "mercosur"
      ? `Patente Mercosur ${display}`
      : format === "old"
        ? `Patente clásica ${display}`
        : `Patente ${display}`

  return (
    <span
      role="img"
      data-slot="license-plate-badge"
      data-plate-format={plateStyle}
      aria-label={ariaLabel}
      className={cn(licensePlateBadgeVariants({ plateStyle, size }), className)}
      {...props}
    >
      {format === "mercosur" ? (
        <span
          aria-hidden="true"
          data-slot="license-plate-band"
          className={plateBandVariants({ size })}
        />
      ) : null}
      <span aria-hidden="true" className={plateTextVariants({ size })}>
        {display}
      </span>
    </span>
  )
}

export { LicensePlateBadge, licensePlateBadgeVariants }
export type { LicensePlateBadgeProps }
