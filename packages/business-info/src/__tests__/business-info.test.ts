import { render } from "@testing-library/react"
import { createElement } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  createClientMock,
  createServerClientMock,
  deleteEqMock,
  deleteMock,
  fromMock,
  getUserMock,
  insertMock,
  profilesUpdateEqMock,
  profilesUpdateMock,
  revalidatePathMock,
  revalidateTagMock,
  unstableCacheMock,
  updateEqMock,
  updateMock,
} = vi.hoisted(() => {
  const getUserMock = vi.fn()
  const updateEqMock = vi.fn()
  const updateMock = vi.fn(() => ({ eq: updateEqMock }))
  const deleteEqMock = vi.fn()
  const deleteMock = vi.fn(() => ({ eq: deleteEqMock }))
  const insertMock = vi.fn()
  const profilesUpdateEqMock = vi.fn()
  const profilesUpdateMock = vi.fn(() => ({ eq: profilesUpdateEqMock }))

  const fromMock = vi.fn((table: string) => {
    if (table === "businesses") {
      return { update: updateMock }
    }
    if (table === "business_hours") {
      return { delete: deleteMock, insert: insertMock }
    }
    if (table === "profiles") {
      return { update: profilesUpdateMock }
    }
    throw new Error(`Unexpected table: ${table}`)
  })

  const createServerClientMock = vi.fn(() =>
    Promise.resolve({
      auth: {
        getUser: getUserMock,
      },
      from: fromMock,
    })
  )

  const createClientMock = vi.fn()

  return {
    createClientMock,
    createServerClientMock,
    deleteEqMock,
    deleteMock,
    fromMock,
    getUserMock,
    insertMock,
    profilesUpdateEqMock,
    profilesUpdateMock,
    revalidatePathMock: vi.fn(),
    revalidateTagMock: vi.fn(),
    unstableCacheMock: vi.fn((fn: (...args: unknown[]) => unknown) => fn),
    updateEqMock,
    updateMock,
  }
})

vi.mock("@supabase/supabase-js", () => ({
  createClient: createClientMock,
}))

vi.mock("@workspace/supabase/server", () => ({
  createServerClient: createServerClientMock,
}))

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
  revalidateTag: revalidateTagMock,
  unstable_cache: unstableCacheMock,
}))

import { saveBusinessInfoAction, updateDisplayNameAction } from "../actions"
import { BusinessJsonLd } from "../json-ld"
import { type BusinessInfo, getBusinessInfo } from "../queries"

describe("BusinessJsonLd", () => {
  it("renders AutoRepair schema for spracing with address, geo, telephone, and split-shift openingHoursSpecification omitting closed days", () => {
    const spracing: BusinessInfo = {
      slug: "spracing",
      name: "SP Racing",
      address: "Av. Warnes 1250, Villa Crespo, CABA",
      placeId: "ChIJ123",
      lat: -34.5988,
      lng: -58.4452,
      phone: "+541148551234",
      whatsappNumber: "5491148551234",
      whatsappMessage: "Hola SP Racing!",
      hours: [
        { weekday: 1, opensAt: "08:30", closesAt: "12:30" },
        { weekday: 1, opensAt: "14:00", closesAt: "18:30" },
        { weekday: 6, opensAt: "09:00", closesAt: "13:00" },
      ],
    }

    const { container } = render(
      createElement(BusinessJsonLd, {
        business: spracing,
        url: "https://spracing.com.ar",
      })
    )
    const script = container.querySelector('script[type="application/ld+json"]')
    expect(script).not.toBeNull()

    const parsed = JSON.parse(script!.textContent ?? "{}") as Record<
      string,
      unknown
    >
    expect(parsed["@context"]).toBe("https://schema.org")
    expect(parsed["@type"]).toBe("AutoRepair")
    expect(parsed.name).toBe("SP Racing")
    expect(parsed.url).toBe("https://spracing.com.ar")
    expect(parsed.telephone).toBe("+541148551234")
    expect(parsed.address).toEqual({
      "@type": "PostalAddress",
      streetAddress: "Av. Warnes 1250, Villa Crespo, CABA",
      addressCountry: "AR",
    })
    expect(parsed.geo).toEqual({
      "@type": "GeoCoordinates",
      latitude: -34.5988,
      longitude: -58.4452,
    })
    expect(parsed.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Monday",
        opens: "08:30",
        closes: "12:30",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Monday",
        opens: "14:00",
        closes: "18:30",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Saturday",
        opens: "09:00",
        closes: "13:00",
      },
    ])
  })

  it("renders AutoPartsStore schema for elnuevopalacio and omits missing optional fields", () => {
    const palacio: BusinessInfo = {
      slug: "elnuevopalacio",
      name: "El Nuevo Palacio",
      address: "Av. Warnes 1280, Villa Crespo, CABA",
      placeId: null,
      lat: null,
      lng: null,
      phone: null,
      whatsappNumber: null,
      whatsappMessage: null,
      hours: [],
    }

    const { container } = render(
      createElement(BusinessJsonLd, { business: palacio })
    )
    const script = container.querySelector('script[type="application/ld+json"]')
    expect(script).not.toBeNull()

    const parsed = JSON.parse(script!.textContent ?? "{}") as Record<
      string,
      unknown
    >
    expect(parsed["@type"]).toBe("AutoPartsStore")
    expect(parsed.name).toBe("El Nuevo Palacio")
    expect(parsed.address).toEqual({
      "@type": "PostalAddress",
      streetAddress: "Av. Warnes 1280, Villa Crespo, CABA",
      addressCountry: "AR",
    })
    expect(parsed.geo).toBeUndefined()
    expect(parsed.telephone).toBeUndefined()
    expect(parsed.openingHoursSpecification).toBeUndefined()
  })
})

describe("saveBusinessInfoAction", () => {
  beforeEach(() => {
    createServerClientMock.mockClear()
    fromMock.mockClear()
    getUserMock.mockReset()
    updateMock.mockClear()
    updateEqMock.mockReset()
    deleteMock.mockClear()
    deleteEqMock.mockReset()
    insertMock.mockReset()
    revalidateTagMock.mockClear()
    revalidatePathMock.mockClear()

    getUserMock.mockResolvedValue({
      data: { user: { id: "staff-1" } },
      error: null,
    })
    updateEqMock.mockResolvedValue({ error: null })
    deleteEqMock.mockResolvedValue({ error: null })
    insertMock.mockResolvedValue({ error: null })
  })

  it("rejects overlapping hours before any DB write or cache revalidation", async () => {
    const result = await saveBusinessInfoAction("spracing", {
      address: "Av. Warnes 1250, CABA",
      placeId: "ChIJ123",
      lat: -34.5988,
      lng: -58.4452,
      phone: "+54 11 4855-1234",
      whatsappNumber: "+54 9 11 4855-1234",
      whatsappMessage: "Hola!",
      hours: [
        { weekday: 1, opensAt: "08:30", closesAt: "13:00" },
        { weekday: 1, opensAt: "12:30", closesAt: "18:30" },
      ],
    })

    expect(result.ok).toBe(false)
    expect(fromMock).not.toHaveBeenCalled()
    expect(updateMock).not.toHaveBeenCalled()
    expect(deleteMock).not.toHaveBeenCalled()
    expect(insertMock).not.toHaveBeenCalled()
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it("rejects invalid Argentine phone numbers before any DB write", async () => {
    const result = await saveBusinessInfoAction("elnuevopalacio", {
      address: "Av. Warnes 1280",
      phone: "12345",
      whatsappNumber: "",
      whatsappMessage: "",
      hours: [],
    })

    expect(result.ok).toBe(false)
    expect(fromMock).not.toHaveBeenCalled()
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it("rejects unauthenticated requests before any DB write", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null })

    const result = await saveBusinessInfoAction("spracing", {
      address: "Av. Warnes 1250",
      hours: [{ weekday: 1, opensAt: "08:30", closesAt: "12:30" }],
    })

    expect(result.ok).toBe(false)
    expect(fromMock).not.toHaveBeenCalled()
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it("updates business info, replaces business hours, and calls revalidateTag on valid input", async () => {
    const result = await saveBusinessInfoAction("spracing", {
      address: "  Av. Warnes 1250, CABA  ",
      placeId: "ChIJ123",
      lat: -34.5988,
      lng: -58.4452,
      phone: " +54 11 4855-1234 ",
      whatsappNumber: "+54 9 11 4855-1234",
      whatsappMessage: "  Hola SP Racing!  ",
      hours: [
        { weekday: 1, opensAt: "08:30", closesAt: "12:30" },
        { weekday: 1, opensAt: "14:00", closesAt: "18:30" },
      ],
    })

    expect(result).toEqual({ ok: true })
    expect(updateMock).toHaveBeenCalledWith({
      address: "Av. Warnes 1250, CABA",
      place_id: "ChIJ123",
      lat: -34.5988,
      lng: -58.4452,
      phone: "+54 11 4855-1234",
      whatsapp_number: "+54 9 11 4855-1234",
      whatsapp_message: "Hola SP Racing!",
    })
    expect(updateEqMock).toHaveBeenCalledWith("slug", "spracing")
    expect(deleteEqMock).toHaveBeenCalledWith("business_slug", "spracing")
    expect(insertMock).toHaveBeenCalledWith([
      {
        business_slug: "spracing",
        weekday: 1,
        opens_at: "08:30",
        closes_at: "12:30",
      },
      {
        business_slug: "spracing",
        weekday: 1,
        opens_at: "14:00",
        closes_at: "18:30",
      },
    ])
    expect(revalidateTagMock).toHaveBeenCalledWith("business-info-spracing", {
      expire: 0,
    })
  })
})

describe("updateDisplayNameAction", () => {
  beforeEach(() => {
    fromMock.mockClear()
    getUserMock.mockReset()
    profilesUpdateMock.mockClear()
    profilesUpdateEqMock.mockReset()
    revalidatePathMock.mockClear()

    getUserMock.mockResolvedValue({
      data: { user: { id: "staff-1" } },
      error: null,
    })
    profilesUpdateEqMock.mockResolvedValue({ error: null })
  })

  it("rejects blank display names before DB write", async () => {
    const result = await updateDisplayNameAction("   ")
    expect(result.ok).toBe(false)
    expect(fromMock).not.toHaveBeenCalled()
  })

  it("updates profiles.display_name and revalidates admin layout", async () => {
    const result = await updateDisplayNameAction("  Juan Pablo  ")
    expect(result).toEqual({ ok: true, displayName: "Juan Pablo" })
    expect(profilesUpdateMock).toHaveBeenCalledWith({
      display_name: "Juan Pablo",
    })
    expect(profilesUpdateEqMock).toHaveBeenCalledWith("id", "staff-1")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin", "layout")
  })
})

describe("getBusinessInfo", () => {
  beforeEach(() => {
    createClientMock.mockReset()
    unstableCacheMock.mockClear()
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co"
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test"
  })

  it("caches with tag business-info-${slug} and normalizes HH:MM:SS hours to HH:MM", async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: {
        slug: "spracing",
        name: "SP Racing",
        address: "Av. Warnes 1250",
        place_id: "ChIJ123",
        lat: -34.5988,
        lng: -58.4452,
        phone: "+541148551234",
        whatsapp_number: "5491148551234",
        whatsapp_message: "Hola!",
      },
      error: null,
    })

    const orderOpensAtMock = vi.fn().mockResolvedValue({
      data: [{ weekday: 1, opens_at: "08:30:00", closes_at: "12:30:00" }],
      error: null,
    })

    createClientMock.mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === "businesses") {
          return {
            select: () => ({
              eq: () => ({ maybeSingle: maybeSingleMock }),
            }),
          }
        }
        if (table === "business_hours") {
          return {
            select: () => ({
              eq: () => ({
                order: () => ({ order: orderOpensAtMock }),
              }),
            }),
          }
        }
        throw new Error(`Unexpected table: ${table}`)
      }),
    })

    const info = await getBusinessInfo("spracing")

    expect(unstableCacheMock).toHaveBeenCalledWith(
      expect.any(Function),
      ["business-info", "spracing"],
      {
        tags: ["business-info-spracing"],
        revalidate: 3600,
      }
    )
    expect(info).toEqual({
      slug: "spracing",
      name: "SP Racing",
      address: "Av. Warnes 1250",
      placeId: "ChIJ123",
      lat: -34.5988,
      lng: -58.4452,
      phone: "+541148551234",
      whatsappNumber: "5491148551234",
      whatsappMessage: "Hola!",
      hours: [{ weekday: 1, opensAt: "08:30", closesAt: "12:30" }],
    })
  })
})
