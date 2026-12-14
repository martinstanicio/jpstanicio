import { render } from "@testing-library/react"
import { createElement } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  createClientMock,
  createServerClientMock,
  getUserMock,
  profilesUpdateEqMock,
  profilesUpdateMock,
  revalidatePathMock,
  revalidateTagMock,
  rpcMock,
  unstableCacheMock,
} = vi.hoisted(() => {
  const getUserMock = vi.fn()
  const profilesUpdateEqMock = vi.fn()
  const profilesUpdateMock = vi.fn(() => ({ eq: profilesUpdateEqMock }))
  const rpcMock = vi.fn()

  const fromMock = vi.fn((table: string) => {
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
      rpc: rpcMock,
    })
  )

  const createClientMock = vi.fn()

  return {
    createClientMock,
    createServerClientMock,
    getUserMock,
    profilesUpdateEqMock,
    profilesUpdateMock,
    revalidatePathMock: vi.fn(),
    revalidateTagMock: vi.fn(),
    rpcMock,
    unstableCacheMock: vi.fn((fn: (...args: unknown[]) => unknown) => fn),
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

import { updateDisplayNameAction } from "../actions"
import { BusinessJsonLd } from "../json-ld"
import { type BusinessInfo, getBusinessInfo } from "../queries"
import { saveBusinessInfo } from "../save-business-info"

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

describe("saveBusinessInfo", () => {
  beforeEach(() => {
    createServerClientMock.mockClear()
    getUserMock.mockReset()
    rpcMock.mockReset()
    revalidateTagMock.mockClear()
    revalidatePathMock.mockClear()

    getUserMock.mockResolvedValue({
      data: { user: { id: "staff-1" } },
      error: null,
    })
    rpcMock.mockResolvedValue({ error: null })
  })

  it("rejects overlapping hours before any DB write or cache revalidation", async () => {
    const result = await saveBusinessInfo("spracing", {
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
    expect(rpcMock).not.toHaveBeenCalled()
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it("rejects invalid Argentine phone numbers before any DB write", async () => {
    const result = await saveBusinessInfo("elnuevopalacio", {
      address: "Av. Warnes 1280",
      phone: "12345",
      whatsappNumber: "",
      whatsappMessage: "",
      hours: [],
    })

    expect(result.ok).toBe(false)
    expect(rpcMock).not.toHaveBeenCalled()
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it("rejects unauthenticated requests before any DB write", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null })

    const result = await saveBusinessInfo("spracing", {
      address: "Av. Warnes 1250",
      hours: [{ weekday: 1, opensAt: "08:30", closesAt: "12:30" }],
    })

    expect(result.ok).toBe(false)
    expect(rpcMock).not.toHaveBeenCalled()
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it("calls save_business_info RPC atomically and revalidates tags/paths on valid input", async () => {
    const result = await saveBusinessInfo("spracing", {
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
    expect(rpcMock).toHaveBeenCalledWith("save_business_info", {
      p_slug: "spracing",
      p_address: "Av. Warnes 1250, CABA",
      p_place_id: "ChIJ123",
      p_lat: -34.5988,
      p_lng: -58.4452,
      p_phone: "+54 11 4855-1234",
      p_whatsapp_number: "+54 9 11 4855-1234",
      p_whatsapp_message: "Hola SP Racing!",
      p_hours: [
        {
          weekday: 1,
          opens_at: "08:30",
          closes_at: "12:30",
        },
        {
          weekday: 1,
          opens_at: "14:00",
          closes_at: "18:30",
        },
      ],
    })
    expect(revalidateTagMock).toHaveBeenCalledWith("business-info-spracing", {
      expire: 0,
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/negocio")
  })

  it("returns error and skips revalidation when RPC fails", async () => {
    rpcMock.mockResolvedValue({
      error: { code: "23P01", message: "Business hours overlap" },
    })

    const result = await saveBusinessInfo("spracing", {
      address: "Av. Warnes 1250, CABA",
      hours: [{ weekday: 1, opensAt: "08:30", closesAt: "12:30" }],
    })

    expect(result).toEqual({
      ok: false,
      error: "No pudimos guardar los horarios. Verificá que no se superpongan.",
    })
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })
})

describe("updateDisplayNameAction", () => {
  beforeEach(() => {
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
    expect(profilesUpdateMock).not.toHaveBeenCalled()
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
