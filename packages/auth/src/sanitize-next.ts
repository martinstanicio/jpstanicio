const DEFAULT_NEXT_PATH = "/admin"

function hasControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || code === 0x7f) {
      return true
    }
  }
  return false
}

/**
 * Validates a post-login redirect target and falls back to `/admin`
 * for external, protocol-relative, or malformed values.
 */
export function sanitizeNextPath(next: string | null | undefined): string {
  if (!next) {
    return DEFAULT_NEXT_PATH
  }

  const trimmed = next.trim()
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    hasControlCharacters(trimmed)
  ) {
    return DEFAULT_NEXT_PATH
  }

  try {
    const parsed = new URL(trimmed, "http://localhost")
    if (
      parsed.origin !== "http://localhost" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) {
      return DEFAULT_NEXT_PATH
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return DEFAULT_NEXT_PATH
  }
}
