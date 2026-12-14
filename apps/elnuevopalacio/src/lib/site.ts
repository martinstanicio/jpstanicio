/**
 * Resolves the canonical public URL for El Nuevo Palacio with a local fallback for CI builds.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (configured) {
    try {
      return new URL(configured).toString().replace(/\/$/, "")
    } catch {
      return "http://localhost:3001"
    }
  }
  return "http://localhost:3001"
}
