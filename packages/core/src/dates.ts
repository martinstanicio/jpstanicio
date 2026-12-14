export const AR_TIMEZONE = "America/Argentina/Buenos_Aires"

const arDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: AR_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

const arKmFormatter = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 0,
})

const ISO_DATE_PREFIX_REGEX = /^(\d{4})-(\d{2})-(\d{2})/

/**
 * Returns today's calendar date (`YYYY-MM-DD`) in `America/Argentina/Buenos_Aires`.
 */
export function getTodayAR(now: Date = new Date()): string {
  const parts = arDateFormatter.formatToParts(now)
  const year = parts.find((part) => part.type === "year")?.value
  const month = parts.find((part) => part.type === "month")?.value
  const day = parts.find((part) => part.type === "day")?.value

  if (!year || !month || !day) {
    return arDateFormatter.format(now)
  }

  return `${year}-${month}-${day}`
}

/**
 * Formats an ISO date string (`YYYY-MM-DD`) as Argentine `dd/mm/aaaa`.
 */
export function formatDateAR(isoDate: string): string {
  const match = ISO_DATE_PREFIX_REGEX.exec(isoDate)
  if (!match) {
    return isoDate
  }
  const [, year, month, day] = match
  return `${day}/${month}/${year}`
}

/**
 * Formats an odometer/mileage number using Argentine thousands separators (e.g. `"85.230 km"`).
 */
export function formatKmAR(km: number): string {
  return `${arKmFormatter.format(Math.round(km))} km`
}

/**
 * Returns `true` when `nextServiceDate` (`YYYY-MM-DD`) is strictly before today in AR time.
 */
export function isServiceOverdue(
  nextServiceDate: string | null,
  now: Date = new Date()
): boolean {
  if (!nextServiceDate) {
    return false
  }
  return nextServiceDate < getTodayAR(now)
}
