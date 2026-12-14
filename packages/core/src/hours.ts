import { AR_TIMEZONE } from "./dates.js"

export type BusinessHourRange = {
  weekday: number
  opensAt: string
  closesAt: string
}

export type OpenStatusAR = {
  isOpen: boolean
  label: string
}

type ParsedHourRange = {
  weekday: number
  opensMin: number
  closesMin: number
  opensFormatted: string
}

const TIME_STRING_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

const WEEKDAY_LABELS_AR: Record<number, string> = {
  0: "dom",
  1: "lun",
  2: "mar",
  3: "mié",
  4: "jue",
  5: "vie",
  6: "sáb",
}

const arClockFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: AR_TIMEZONE,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

function parseTimeToMinutes(
  value: string
): { minutes: number; formatted: string } | null {
  const match = TIME_STRING_REGEX.exec(value.trim())
  if (!match) {
    return null
  }
  const hourStr = match[1]
  const minuteStr = match[2]
  if (hourStr === undefined || minuteStr === undefined) {
    return null
  }
  const hours = Number(hourStr)
  const minutes = Number(minuteStr)
  return {
    minutes: hours * 60 + minutes,
    formatted: `${hourStr}:${minuteStr}`,
  }
}

function getArClock(now: Date): { weekday: number; minutes: number } {
  const parts = arClockFormatter.formatToParts(now)
  const weekdayPart = parts.find((part) => part.type === "weekday")?.value
  const hourPart = parts.find((part) => part.type === "hour")?.value
  const minutePart = parts.find((part) => part.type === "minute")?.value

  const weekday = weekdayPart ? (WEEKDAY_MAP[weekdayPart] ?? 0) : 0
  const hours = hourPart ? Number(hourPart) % 24 : 0
  const minutes = minutePart ? Number(minutePart) : 0

  return {
    weekday,
    minutes: hours * 60 + minutes,
  }
}

function parseValidRanges(hours: BusinessHourRange[]): ParsedHourRange[] {
  const parsed: ParsedHourRange[] = []
  for (const range of hours) {
    if (
      !Number.isInteger(range.weekday) ||
      range.weekday < 0 ||
      range.weekday > 6
    ) {
      continue
    }
    const opens = parseTimeToMinutes(range.opensAt)
    const closes = parseTimeToMinutes(range.closesAt)
    if (!opens || !closes || closes.minutes <= opens.minutes) {
      continue
    }
    parsed.push({
      weekday: range.weekday,
      opensMin: opens.minutes,
      closesMin: closes.minutes,
      opensFormatted: opens.formatted,
    })
  }
  return parsed.sort((a, b) => a.opensMin - b.opensMin)
}

/**
 * Computes whether a business is currently open in `America/Argentina/Buenos_Aires`
 * and returns a localized status label (including next opening day/time when closed).
 */
export function getOpenStatusAR(
  hours: BusinessHourRange[],
  now: Date = new Date()
): OpenStatusAR {
  const ranges = parseValidRanges(hours)
  if (ranges.length === 0) {
    return { isOpen: false, label: "Cerrado" }
  }

  const { weekday, minutes } = getArClock(now)
  const todayRanges = ranges.filter((range) => range.weekday === weekday)

  const activeRange = todayRanges.find(
    (range) => minutes >= range.opensMin && minutes < range.closesMin
  )
  if (activeRange) {
    return { isOpen: true, label: "Abierto ahora" }
  }

  const nextToday = todayRanges.find((range) => range.opensMin > minutes)
  if (nextToday) {
    return {
      isOpen: false,
      label: `Cerrado · abre hoy ${nextToday.opensFormatted}`,
    }
  }

  for (let offset = 1; offset <= 7; offset++) {
    const candidateWeekday = (weekday + offset) % 7
    const nextRange = ranges.find((range) => range.weekday === candidateWeekday)
    if (nextRange) {
      const dayLabel = WEEKDAY_LABELS_AR[candidateWeekday] ?? ""
      return {
        isOpen: false,
        label: `Cerrado · abre ${dayLabel} ${nextRange.opensFormatted}`,
      }
    }
  }

  return { isOpen: false, label: "Cerrado" }
}

/**
 * Validates that every hour range has valid weekday/times, `closesAt > opensAt`,
 * and no two ranges on the same weekday overlap. Returns an error message or `null`.
 */
export function validateHoursNoOverlap(
  hours: BusinessHourRange[]
): string | null {
  const byWeekday = new Map<
    number,
    Array<{ opensMin: number; closesMin: number }>
  >()

  for (const range of hours) {
    if (
      !Number.isInteger(range.weekday) ||
      range.weekday < 0 ||
      range.weekday > 6
    ) {
      return "Día de la semana inválido"
    }

    const opens = parseTimeToMinutes(range.opensAt)
    const closes = parseTimeToMinutes(range.closesAt)
    if (!opens || !closes) {
      return "Formato de horario inválido (usá HH:MM)"
    }

    if (closes.minutes <= opens.minutes) {
      return "El horario de cierre debe ser posterior al de apertura"
    }

    const existing = byWeekday.get(range.weekday) ?? []
    existing.push({ opensMin: opens.minutes, closesMin: closes.minutes })
    byWeekday.set(range.weekday, existing)
  }

  for (const dayRanges of byWeekday.values()) {
    dayRanges.sort(
      (a, b) => a.opensMin - b.opensMin || a.closesMin - b.closesMin
    )
    for (let i = 1; i < dayRanges.length; i++) {
      const prev = dayRanges[i - 1]
      const curr = dayRanges[i]
      if (prev && curr && curr.opensMin < prev.closesMin) {
        return "Los horarios de un mismo día no pueden superponerse"
      }
    }
  }

  return null
}

/**
 * Builds a `https://wa.me/<digits>` link with an optional URL-encoded prefilled message.
 */
export function buildWhatsAppUrl(
  number: string,
  message?: string | null
): string {
  const digits = number.replace(/\D/g, "")
  if (!digits) {
    return ""
  }
  const baseUrl = `https://wa.me/${digits}`
  const trimmedMessage = message?.trim()
  if (!trimmedMessage) {
    return baseUrl
  }
  return `${baseUrl}?text=${encodeURIComponent(trimmedMessage)}`
}
