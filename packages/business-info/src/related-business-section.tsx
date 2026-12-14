import type { BusinessSlug } from "@workspace/supabase"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { ExternalLink } from "lucide-react"
import type { ReactNode } from "react"

const RELATED_BUSINESS_COPY: Record<
  BusinessSlug,
  {
    name: string
    subtitle: string
    pitch: string
    ctaLabel: string
  }
> = {
  spracing: {
    name: "El Nuevo Palacio",
    subtitle: "Casa de repuestos automotrices — Todas las marcas",
    pitch:
      "¿Necesitás repuestos originales o alternativos? Conseguilos en nuestra casa de repuestos.",
    ctaLabel: "Visitar El Nuevo Palacio",
  },
  elnuevopalacio: {
    name: "SP Racing",
    subtitle: "Taller mecánico integral",
    pitch:
      "¿Necesitás mano de obra especializada o consultar el historial de tu auto? Visitá nuestro taller.",
    ctaLabel: "Visitar SP Racing",
  },
}

export type RelatedBusinessSectionProps = {
  /** Slug of the current app; renders a cross-link card to the sibling business. */
  currentSlug: BusinessSlug
  /** Target URL for the sibling site; defaults to `NEXT_PUBLIC_RELATED_SITE_URL`. */
  relatedUrl?: string
  /** Optional custom logo node for the sibling business. */
  logo?: ReactNode
}

/**
 * Cross-promotion card linking SP Racing and El Nuevo Palacio landings.
 */
export function RelatedBusinessSection({
  currentSlug,
  relatedUrl,
  logo,
}: RelatedBusinessSectionProps) {
  const href =
    relatedUrl?.trim() || process.env.NEXT_PUBLIC_RELATED_SITE_URL?.trim() || ""

  if (!href) {
    return null
  }

  const copy = RELATED_BUSINESS_COPY[currentSlug]

  return (
    <section
      aria-labelledby="relacionado-heading"
      className="mx-auto w-full max-w-5xl px-4 py-12"
    >
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {logo}
              <div className="flex flex-col gap-1">
                <CardTitle>
                  <h2 id="relacionado-heading">{copy.name}</h2>
                </CardTitle>
                <CardDescription>{copy.subtitle}</CardDescription>
              </div>
            </div>

            <Button
              nativeButton={false}
              variant="outline"
              render={(props) => (
                <a
                  {...props}
                  role={undefined}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {props.children}
                </a>
              )}
            >
              <span>{copy.ctaLabel}</span>
              <ExternalLink aria-hidden="true" />
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <p>{copy.pitch}</p>
        </CardContent>
      </Card>
    </section>
  )
}
