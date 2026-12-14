import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { publicEnvSchema } from "../env.js"
import {
  businessInfoFormSchema,
  catalogItemSchema,
  plateSchema,
  vehicleFormSchema,
  visitFormSchema,
} from "../schemas.js"

describe("schemas", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // 2026-12-14 10:00 AR
    vi.setSystemTime(new Date("2026-12-14T13:00:00.000Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe("plateSchema", () => {
    it("normalizes valid plates and rejects invalid ones", () => {
      expect(plateSchema.parse("ab-123-cd")).toBe("AB123CD")
      expect(plateSchema.parse("  abc.123 ")).toBe("ABC123")
      expect(plateSchema.safeParse("A123BCD").success).toBe(false)
      expect(plateSchema.safeParse("").success).toBe(false)
    })
  })

  describe("vehicleFormSchema", () => {
    const baseVehicle = {
      plate: "ab-123-cd",
      makeId: "make-vw",
      makeName: "Volkswagen",
      makeOther: "",
      model: "Gol Trend",
      version: "1.6 MSI",
      year: 2017,
      vin: "",
      engine: "CFZ",
    }

    it("accepts a valid vehicle and normalizes the plate", () => {
      const parsed = vehicleFormSchema.parse(baseVehicle)
      expect(parsed.plate).toBe("AB123CD")
      expect(parsed.model).toBe("Gol Trend")
    })

    it("requires makeOther when make is Otra", () => {
      const missingOther = vehicleFormSchema.safeParse({
        ...baseVehicle,
        makeId: "make-otra",
        makeName: "Otra",
        makeOther: "   ",
      })
      expect(missingOther.success).toBe(false)
      if (!missingOther.success) {
        expect(missingOther.error.issues[0]?.path).toContain("makeOther")
      }

      const withOther = vehicleFormSchema.safeParse({
        ...baseVehicle,
        makeId: "make-otra",
        makeName: "Otra",
        makeOther: "Chery",
      })
      expect(withOther.success).toBe(true)
    })

    it("rejects out-of-range years", () => {
      expect(
        vehicleFormSchema.safeParse({ ...baseVehicle, year: 1949 }).success
      ).toBe(false)
      expect(
        vehicleFormSchema.safeParse({ ...baseVehicle, year: 2028 }).success
      ).toBe(false)
      expect(
        vehicleFormSchema.safeParse({ ...baseVehicle, year: 2027 }).success
      ).toBe(true)
    })
  })

  describe("visitFormSchema", () => {
    const baseVisit = {
      visitDate: "2026-12-14",
      odometerKm: 85230,
      items: [
        {
          categoryId: "cat-oil",
          description: "Cambio de aceite 5W30",
          parts: "Filtro de aceite",
        },
      ],
      mechanicIds: ["mech-1"],
      nextServiceKm: 95000,
      nextServiceDate: "2027-06-14",
      internalNote: "Cliente atento",
    }

    it("accepts a valid visit", () => {
      expect(visitFormSchema.safeParse(baseVisit).success).toBe(true)
    })

    it("rejects future visitDate relative to AR today", () => {
      const res = visitFormSchema.safeParse({
        ...baseVisit,
        visitDate: "2026-12-15",
      })
      expect(res.success).toBe(false)
    })

    it("rejects empty work items or empty mechanics", () => {
      expect(
        visitFormSchema.safeParse({ ...baseVisit, items: [] }).success
      ).toBe(false)
      expect(
        visitFormSchema.safeParse({ ...baseVisit, mechanicIds: [] }).success
      ).toBe(false)
    })

    it("rejects nextServiceKm <= odometerKm", () => {
      expect(
        visitFormSchema.safeParse({
          ...baseVisit,
          nextServiceKm: 85230,
        }).success
      ).toBe(false)
      expect(
        visitFormSchema.safeParse({
          ...baseVisit,
          nextServiceKm: 80000,
        }).success
      ).toBe(false)
    })

    it("rejects nextServiceDate <= visitDate", () => {
      expect(
        visitFormSchema.safeParse({
          ...baseVisit,
          nextServiceDate: "2026-12-14",
        }).success
      ).toBe(false)
      expect(
        visitFormSchema.safeParse({
          ...baseVisit,
          nextServiceDate: "2026-12-01",
        }).success
      ).toBe(false)
    })
  })

  describe("businessInfoFormSchema", () => {
    const validBusiness = {
      address: "Av. Corrientes 4500, CABA",
      placeId: "ChIJ123",
      lat: -34.6037,
      lng: -58.4316,
      phone: "+54 11 4567-8901",
      whatsappNumber: "+54 9 11 1234-5678",
      whatsappMessage: "Hola! Quería consultar",
      hours: [
        { weekday: 1, opensAt: "08:00", closesAt: "12:00" },
        { weekday: 1, opensAt: "14:00", closesAt: "18:00" },
      ],
    }

    it("accepts valid business info and rejects overlapping hours", () => {
      expect(businessInfoFormSchema.safeParse(validBusiness).success).toBe(true)

      expect(
        businessInfoFormSchema.safeParse({
          ...validBusiness,
          hours: [
            { weekday: 1, opensAt: "08:00", closesAt: "13:00" },
            { weekday: 1, opensAt: "12:00", closesAt: "18:00" },
          ],
        }).success
      ).toBe(false)

      expect(
        businessInfoFormSchema.safeParse({
          ...validBusiness,
          phone: "12345",
        }).success
      ).toBe(false)
    })
  })

  describe("catalogItemSchema", () => {
    it("requires a non-empty name", () => {
      expect(catalogItemSchema.parse({ name: "  Frenos  " })).toEqual({
        name: "Frenos",
      })
      expect(catalogItemSchema.safeParse({ name: "   " }).success).toBe(false)
    })
  })

  describe("publicEnvSchema", () => {
    it("validates required public env vars", () => {
      const valid = {
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_key",
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "AIzaSyExample",
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
        NEXT_PUBLIC_RELATED_SITE_URL: "http://localhost:3001",
      }
      expect(publicEnvSchema.safeParse(valid).success).toBe(true)
      expect(
        publicEnvSchema.safeParse({
          ...valid,
          NEXT_PUBLIC_SUPABASE_URL: "not-a-url",
        }).success
      ).toBe(false)
    })
  })
})
