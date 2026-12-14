import { describe, expect, it } from "vitest"
import {
  AR_TIMEZONE,
  formatDateAR,
  formatKmAR,
  getTodayAR,
  isServiceOverdue,
} from "../dates.js"
import {
  type BusinessHourRange,
  buildWhatsAppUrl,
  getOpenStatusAR,
  validateHoursNoOverlap,
} from "../hours.js"

describe("dates (America/Argentina/Buenos_Aires)", () => {
  it("uses America/Argentina/Buenos_Aires timezone", () => {
    expect(AR_TIMEZONE).toBe("America/Argentina/Buenos_Aires")
  })

  it("computes today in AR across UTC midnight boundary", () => {
    // 2026-12-14T02:59:59.999Z is 2026-12-13 23:59:59.999 in AR (UTC-3)
    expect(getTodayAR(new Date("2026-12-14T02:59:59.999Z"))).toBe("2026-12-13")
    // 2026-12-14T03:00:00.000Z is 2026-12-14 00:00:00.000 in AR (UTC-3)
    expect(getTodayAR(new Date("2026-12-14T03:00:00.000Z"))).toBe("2026-12-14")
  })

  it("formats ISO dates to dd/mm/aaaa and mileage with thousands separator", () => {
    expect(formatDateAR("2026-11-12")).toBe("12/11/2026")
    expect(formatDateAR("2026-01-05")).toBe("05/01/2026")
    expect(formatKmAR(85230)).toBe("85.230 km")
    expect(formatKmAR(0)).toBe("0 km")
    expect(formatKmAR(123456)).toBe("123.456 km")
  })

  it("evaluates isServiceOverdue at the AR midnight boundary", () => {
    expect(isServiceOverdue(null, new Date("2026-12-14T15:00:00Z"))).toBe(false)

    // Service due 2026-12-13: still not overdue at 23:59:59 AR (02:59:59 UTC next day)
    expect(
      isServiceOverdue("2026-12-13", new Date("2026-12-14T02:59:59.999Z"))
    ).toBe(false)

    // Overdue starting at 00:00:00 AR (03:00:00 UTC)
    expect(
      isServiceOverdue("2026-12-13", new Date("2026-12-14T03:00:00.000Z"))
    ).toBe(true)

    expect(
      isServiceOverdue("2026-12-20", new Date("2026-12-14T03:00:00.000Z"))
    ).toBe(false)
  })
})

describe("hours and WhatsApp helpers", () => {
  const splitShiftWeek: BusinessHourRange[] = [
    // Mon-Fri: 08:00-12:00, 14:00-18:00
    ...[1, 2, 3, 4, 5].flatMap((weekday) => [
      { weekday, opensAt: "08:00", closesAt: "12:00" },
      { weekday, opensAt: "14:00", closesAt: "18:00" },
    ]),
    // Saturday: 08:00-13:00
    { weekday: 6, opensAt: "08:00", closesAt: "13:00" },
    // Sunday (0): closed
  ]

  it("computes open status across split shifts and UTC midnight crossings in AR time", () => {
    // Monday 2026-12-14 08:00 AR = 11:00 UTC
    expect(
      getOpenStatusAR(splitShiftWeek, new Date("2026-12-14T11:00:00Z"))
    ).toEqual({
      isOpen: true,
      label: "Abierto ahora",
    })

    // Monday 2026-12-14 12:00 AR = 15:00 UTC (midday break)
    expect(
      getOpenStatusAR(splitShiftWeek, new Date("2026-12-14T15:00:00Z"))
    ).toEqual({
      isOpen: false,
      label: "Cerrado · abre hoy 14:00",
    })

    // Monday 2026-12-14 14:30 AR = 17:30 UTC (afternoon shift)
    expect(
      getOpenStatusAR(splitShiftWeek, new Date("2026-12-14T17:30:00Z"))
    ).toEqual({
      isOpen: true,
      label: "Abierto ahora",
    })

    // Monday 2026-12-14 21:30 AR = Tuesday 2026-12-15T00:30:00Z (crosses UTC midnight!)
    expect(
      getOpenStatusAR(splitShiftWeek, new Date("2026-12-15T00:30:00Z"))
    ).toEqual({
      isOpen: false,
      label: "Cerrado · abre mar 08:00",
    })

    // Sunday 2026-12-13 22:00 AR = Monday 2026-12-14T01:00:00Z (UTC is Monday, AR is Sunday)
    expect(
      getOpenStatusAR(splitShiftWeek, new Date("2026-12-14T01:00:00Z"))
    ).toEqual({
      isOpen: false,
      label: "Cerrado · abre lun 08:00",
    })

    // Saturday 2026-12-19 15:00 AR = 18:00 UTC -> skips closed Sunday, opens Monday
    expect(
      getOpenStatusAR(splitShiftWeek, new Date("2026-12-19T18:00:00Z"))
    ).toEqual({
      isOpen: false,
      label: "Cerrado · abre lun 08:00",
    })

    // Empty schedule
    expect(getOpenStatusAR([], new Date("2026-12-14T11:00:00Z"))).toEqual({
      isOpen: false,
      label: "Cerrado",
    })
  })

  it("supports Postgres HH:MM:SS time strings in getOpenStatusAR", () => {
    const dbHours: BusinessHourRange[] = [
      { weekday: 1, opensAt: "08:00:00", closesAt: "12:00:00" },
    ]
    expect(getOpenStatusAR(dbHours, new Date("2026-12-14T12:00:00Z"))).toEqual({
      isOpen: true,
      label: "Abierto ahora",
    })
    expect(getOpenStatusAR(dbHours, new Date("2026-12-14T15:00:00Z"))).toEqual({
      isOpen: false,
      label: "Cerrado · abre lun 08:00",
    })
  })

  it("validates overlapping hours and invalid open/close ranges", () => {
    expect(validateHoursNoOverlap(splitShiftWeek)).toBeNull()
    expect(
      validateHoursNoOverlap([
        { weekday: 1, opensAt: "08:00", closesAt: "12:00" },
        { weekday: 1, opensAt: "12:00", closesAt: "16:00" },
      ])
    ).toBeNull()

    // Overlapping: 08:00-13:00 + 12:00-18:00
    expect(
      validateHoursNoOverlap([
        { weekday: 1, opensAt: "08:00", closesAt: "13:00" },
        { weekday: 1, opensAt: "12:00", closesAt: "18:00" },
      ])
    ).not.toBeNull()

    // closes <= opens
    expect(
      validateHoursNoOverlap([
        { weekday: 2, opensAt: "12:00", closesAt: "12:00" },
      ])
    ).not.toBeNull()
    expect(
      validateHoursNoOverlap([
        { weekday: 2, opensAt: "18:00", closesAt: "08:00" },
      ])
    ).not.toBeNull()
  })

  it("builds WhatsApp wa.me URLs with digits only and optional encoded message", () => {
    expect(buildWhatsAppUrl("+54 9 11 1234-5678")).toBe(
      "https://wa.me/5491112345678"
    )
    expect(buildWhatsAppUrl("+54 9 11 1234-5678", null)).toBe(
      "https://wa.me/5491112345678"
    )
    expect(buildWhatsAppUrl("+54 9 11 1234-5678", "   ")).toBe(
      "https://wa.me/5491112345678"
    )
    expect(
      buildWhatsAppUrl("+54 9 11 1234-5678", "Hola! Quería consultar")
    ).toBe("https://wa.me/5491112345678?text=Hola!%20Quer%C3%ADa%20consultar")
  })
})
