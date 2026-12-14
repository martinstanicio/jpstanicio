import { isValidPlate, normalizePlate } from "@workspace/core"

export type PlateRouteResolution =
  | { kind: "valid"; canonical: string }
  | { kind: "redirect"; canonical: string }
  | { kind: "invalid" }

function safeDecodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

/**
 * Classifies a dynamic `/historial/[patente]` route segment into canonical valid,
 * redirect-to-canonical, or invalid plate states.
 */
export function resolvePlateRoute(rawParam: string): PlateRouteResolution {
  const decoded = safeDecodeParam(rawParam)
  const canonical = normalizePlate(decoded)

  if (!isValidPlate(canonical)) {
    return { kind: "invalid" }
  }

  if (rawParam !== canonical) {
    return { kind: "redirect", canonical }
  }

  return { kind: "valid", canonical }
}
