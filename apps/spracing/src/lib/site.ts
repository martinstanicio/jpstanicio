/**
 * Resolves the canonical public URL for SP Racing with a local fallback for CI builds.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (configured) {
    try {
      return new URL(configured).toString().replace(/\/$/, "")
    } catch {
      return "http://localhost:3000"
    }
  }
  return "http://localhost:3000"
}
