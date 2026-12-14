import type { BusinessSlug } from "@workspace/supabase"
import type { BusinessInfo } from "./queries"

const SCHEMA_TYPE_BY_SLUG: Record<
  BusinessSlug,
  "AutoRepair" | "AutoPartsStore"
> = {
  spracing: "AutoRepair",
  elnuevopalacio: "AutoPartsStore",
}

const SCHEMA_DAY_OF_WEEK: Record<number, string> = {
  0: "Sunday",
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
}

function normalizeTimeHHMM(value: string): string {
  return value.trim().slice(0, 5)
}

export type BusinessJsonLdProps = {
  business: BusinessInfo
  url?: string
}

/**
 * Builds a Schema.org `AutoRepair` or `AutoPartsStore` JSON-LD payload from `BusinessInfo`.
 * Split shifts are emitted as separate `OpeningHoursSpecification` entries and closed days are omitted.
 */
export function buildBusinessJsonLd(
  business: BusinessInfo,
  url?: string
): Record<string, unknown> {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": SCHEMA_TYPE_BY_SLUG[business.slug],
    name: business.name,
  }

  const trimmedUrl = url?.trim()
  if (trimmedUrl) {
    schema.url = trimmedUrl
  }

  const trimmedPhone = business.phone?.trim()
  if (trimmedPhone) {
    schema.telephone = trimmedPhone
  }

  const trimmedAddress = business.address?.trim()
  if (trimmedAddress) {
    schema.address = {
      "@type": "PostalAddress",
      streetAddress: trimmedAddress,
      addressCountry: "AR",
    }
  }

  if (business.lat !== null && business.lng !== null) {
    schema.geo = {
      "@type": "GeoCoordinates",
      latitude: business.lat,
      longitude: business.lng,
    }
  }

  const sortedHours = [...business.hours].sort(
    (a, b) => a.weekday - b.weekday || a.opensAt.localeCompare(b.opensAt)
  )

  const openingHoursSpecification = sortedHours
    .map((range) => {
      const dayOfWeek = SCHEMA_DAY_OF_WEEK[range.weekday]
      if (!dayOfWeek) {
        return null
      }
      return {
        "@type": "OpeningHoursSpecification",
        dayOfWeek,
        opens: normalizeTimeHHMM(range.opensAt),
        closes: normalizeTimeHHMM(range.closesAt),
      }
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)

  if (openingHoursSpecification.length > 0) {
    schema.openingHoursSpecification = openingHoursSpecification
  }

  return schema
}

/**
 * Renders `<script type="application/ld+json">` structured data for the business landing page.
 */
export function BusinessJsonLd({ business, url }: BusinessJsonLdProps) {
  const payload = buildBusinessJsonLd(business, url)

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(payload).replace(/</g, "\\u003c"),
      }}
    />
  )
}
