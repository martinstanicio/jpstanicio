import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

export type ServiceGridItem = {
  title: string
  description: string
  icon: ReactNode
}

export type ServicesGridProps = {
  /** Section anchor ID (e.g. `"servicios"` or `"repuestos"`). */
  id: string
  /** Section heading. */
  title: string
  /** Optional display typography class for the section heading. */
  titleClassName?: string
  /** One-clause section description. */
  description: string
  /** Optional pill badge displayed on the header row (e.g. `"Todas las marcas"`). */
  badge?: string
  /** Grid column count on large screens; defaults to `4`. */
  columns?: 3 | 4
  /** Items rendered as ReUI/shadcn cards. */
  items: readonly ServiceGridItem[]
}

/**
 * Responsive services / product-lines card grid adapted from Watermelon UI
 * `feature-1` and `feature-4`, composed exclusively with `@workspace/ui/components/*`.
 */
export function ServicesGrid({
  id,
  title,
  titleClassName,
  description,
  badge,
  columns = 4,
  items,
}: ServicesGridProps) {
  const headingId = `${id}-heading`

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2
            id={headingId}
            className={cn(
              "text-foreground text-3xl font-bold tracking-tight",
              titleClassName
            )}
          >
            {title}
          </h2>
          <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed sm:text-base">
            {description}
          </p>
        </div>

        {badge ? (
          <Badge variant="primary-light" radius="full">
            {badge}
          </Badge>
        ) : null}
      </div>

      <div
        className={cn(
          "grid grid-cols-1 gap-4 sm:grid-cols-2",
          columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
        )}
      >
        {items.map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <div className="bg-accent text-accent-foreground mb-2 flex size-10 items-center justify-center rounded-lg">
                {item.icon}
              </div>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  )
}
