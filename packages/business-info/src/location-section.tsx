import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { MapPin, Navigation } from "lucide-react"
import type { BusinessInfo } from "./queries"

export type LocationSectionProps = {
  business: BusinessInfo
  mapsApiKey?: string
}

/**
 * Builds a Google Maps Embed API v1 `place` URL using `place_id` first,
 * falling back to coordinates or formatted address when `place_id` is unset.
 */
export function buildGoogleMapsEmbedUrl(
  business: Pick<BusinessInfo, "address" | "lat" | "lng" | "placeId">,
  apiKey?: string
): string | null {
  const trimmedKey = apiKey?.trim()
  if (!trimmedKey) {
    return null
  }

  const trimmedPlaceId = business.placeId?.trim()
  if (trimmedPlaceId) {
    return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(trimmedKey)}&q=place_id:${encodeURIComponent(trimmedPlaceId)}`
  }

  if (business.lat !== null && business.lng !== null) {
    return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(trimmedKey)}&q=${encodeURIComponent(`${business.lat},${business.lng}`)}`
  }

  const trimmedAddress = business.address?.trim()
  if (trimmedAddress) {
    return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(trimmedKey)}&q=${encodeURIComponent(trimmedAddress)}`
  }

  return null
}

/**
 * Builds a Google Maps directions link for the `Cómo llegar` CTA.
 */
export function buildGoogleMapsDirectionsUrl(
  business: Pick<BusinessInfo, "address" | "lat" | "lng" | "placeId">
): string | null {
  const trimmedAddress = business.address?.trim()
  const destination =
    trimmedAddress ||
    (business.lat !== null && business.lng !== null
      ? `${business.lat},${business.lng}`
      : null)
  const trimmedPlaceId = business.placeId?.trim()

  if (!destination && !trimmedPlaceId) {
    return null
  }

  const params = new URLSearchParams({ api: "1" })
  if (destination) {
    params.set("destination", destination)
  }
  if (trimmedPlaceId) {
    params.set("destination_place_id", trimmedPlaceId)
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`
}

/**
 * Public landing section displaying the business address, lazy-loaded Google Maps
 * embed, and `Cómo llegar` directions button. Hides gracefully when unconfigured.
 */
export function LocationSection({
  business,
  mapsApiKey,
}: LocationSectionProps) {
  const resolvedApiKey =
    mapsApiKey ?? process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
  const embedUrl = buildGoogleMapsEmbedUrl(business, resolvedApiKey)
  const directionsUrl = buildGoogleMapsDirectionsUrl(business)
  const address = business.address?.trim()

  if (!address && !embedUrl && !directionsUrl) {
    return null
  }

  return (
    <section
      id="ubicacion"
      aria-labelledby="ubicacion-heading"
      className="mx-auto w-full max-w-5xl px-4 py-12"
    >
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 id="ubicacion-heading">Ubicación</h2>
          </CardTitle>
          <CardDescription>
            Encontranos en nuestro local y calculá cómo llegar.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="grid items-center gap-6 md:grid-cols-2">
            {embedUrl ? (
              <div className="bg-muted overflow-hidden rounded-lg border">
                <iframe
                  title={`Mapa de ${business.name}`}
                  src={embedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-80 w-full border-0"
                  allowFullScreen
                />
              </div>
            ) : null}

            <div className="flex flex-col items-start gap-4">
              {address ? (
                <div className="flex items-start gap-2.5">
                  <MapPin aria-hidden="true" className="mt-0.5 shrink-0" />
                  <p>{address}</p>
                </div>
              ) : null}

              {directionsUrl ? (
                <Button
                  nativeButton={false}
                  render={(props) => (
                    <a
                      {...props}
                      role={undefined}
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {props.children}
                    </a>
                  )}
                >
                  <Navigation aria-hidden="true" />
                  <span>Cómo llegar</span>
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
