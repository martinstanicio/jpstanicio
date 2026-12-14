import { visitFormSchema } from "@workspace/core"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { getUserMock, fromMock, rpcMock, revalidatePathMock } = vi.hoisted(
  () => ({
    getUserMock: vi.fn(),
    fromMock: vi.fn(),
    rpcMock: vi.fn(),
    revalidatePathMock: vi.fn(),
  })
)

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}))

vi.mock("@workspace/supabase/server", () => ({
  createServerClient: vi.fn(() =>
    Promise.resolve({
      auth: {
        getUser: getUserMock,
      },
      from: fromMock,
      rpc: rpcMock,
    })
  ),
}))

import {
  createVisitAction,
  softDeleteVisitAction,
  updateVisitAction,
} from "@/app/admin/visitas/actions"
import { shouldWarnLowerOdometer } from "@/lib/visits"

type VisitMockConfig = {
  vehicle?: { id: string; plate: string; deleted_at?: string | null } | null
  categories?: Array<{ id: string; archived_at: string | null }>
  profiles?: Array<{ id: string }>
  existingVisit?: {
    id: string
    vehicle_id: string
    vehicles: { id: string; plate: string; deleted_at: string | null } | null
  } | null
  existingVisitItemCategories?: Array<{ category_id: string }>
  insertVisitResult?: {
    data: { id: string } | null
    error: { message: string } | null
  }
  updateVisitError?: { message: string } | null
}

function mockSupabaseForVisits(config: VisitMockConfig = {}) {
  const visitsInsertSpy = vi.fn(() => ({
    select: () => ({
      single: () =>
        Promise.resolve(
          config.insertVisitResult ?? {
            data: { id: "visit-new" },
            error: null,
          }
        ),
    }),
  }))
  const visitsUpdateSpy = vi.fn(() => ({
    eq: () => ({
      is: () =>
        Promise.resolve({
          error: config.updateVisitError ?? null,
        }),
    }),
  }))
  const visitsDeleteSpy = vi.fn()

  const itemsInsertSpy = vi.fn(() => Promise.resolve({ error: null }))
  const itemsDeleteSpy = vi.fn(() => ({
    eq: () => Promise.resolve({ error: null }),
  }))

  const mechanicsInsertSpy = vi.fn(() => Promise.resolve({ error: null }))
  const mechanicsDeleteSpy = vi.fn(() => ({
    eq: () => Promise.resolve({ error: null }),
  }))

  fromMock.mockImplementation((table: string) => {
    if (table === "vehicles") {
      return {
        select: () => ({
          eq: () => ({
            is: () => ({
              maybeSingle: () =>
                Promise.resolve({
                  data: config.vehicle ?? null,
                  error: null,
                }),
            }),
          }),
        }),
      }
    }

    if (table === "work_categories") {
      return {
        select: () => ({
          in: () =>
            Promise.resolve({
              data: config.categories ?? [],
              error: null,
            }),
        }),
      }
    }

    if (table === "profiles") {
      return {
        select: () => ({
          in: () =>
            Promise.resolve({
              data: config.profiles ?? [],
              error: null,
            }),
        }),
      }
    }

    if (table === "visits") {
      return {
        select: () => ({
          eq: () => ({
            is: () => ({
              maybeSingle: () =>
                Promise.resolve({
                  data: config.existingVisit ?? null,
                  error: null,
                }),
            }),
          }),
        }),
        insert: visitsInsertSpy,
        update: visitsUpdateSpy,
        delete: visitsDeleteSpy,
      }
    }

    if (table === "visit_items") {
      return {
        select: () => ({
          eq: () =>
            Promise.resolve({
              data: config.existingVisitItemCategories ?? [],
              error: null,
            }),
        }),
        insert: itemsInsertSpy,
        delete: itemsDeleteSpy,
      }
    }

    if (table === "visit_mechanics") {
      return {
        insert: mechanicsInsertSpy,
        delete: mechanicsDeleteSpy,
      }
    }

    throw new Error(`Unexpected table: ${table}`)
  })

  return {
    visitsInsertSpy,
    visitsUpdateSpy,
    visitsDeleteSpy,
    itemsInsertSpy,
    itemsDeleteSpy,
    mechanicsInsertSpy,
    mechanicsDeleteSpy,
  }
}

describe("shouldWarnLowerOdometer & visitFormSchema", () => {
  it("warns when entered odometer is lower than last recorded km while visitFormSchema still accepts it", () => {
    expect(shouldWarnLowerOdometer(70000, 76900)).toBe(true)
    expect(shouldWarnLowerOdometer(76900, 76900)).toBe(false)
    expect(shouldWarnLowerOdometer(85230, 76900)).toBe(false)
    expect(shouldWarnLowerOdometer(70000, null)).toBe(false)
    expect(shouldWarnLowerOdometer(null, 76900)).toBe(false)
    expect(shouldWarnLowerOdometer(Number.NaN, 76900)).toBe(false)

    const parsed = visitFormSchema.safeParse({
      visitDate: "2026-12-10",
      odometerKm: 70000,
      items: [{ categoryId: "cat-1", description: "Control", parts: null }],
      mechanicIds: ["mech-1"],
    })
    expect(parsed.success).toBe(true)
  })

  it("rejects empty items array", () => {
    const parsed = visitFormSchema.safeParse({
      visitDate: "2026-12-10",
      odometerKm: 85230,
      items: [],
      mechanicIds: ["mech-1"],
    })
    expect(parsed.success).toBe(false)
  })

  it("rejects empty mechanicIds array", () => {
    const parsed = visitFormSchema.safeParse({
      visitDate: "2026-12-10",
      odometerKm: 85230,
      items: [{ categoryId: "cat-1", description: "Service", parts: null }],
      mechanicIds: [],
    })
    expect(parsed.success).toBe(false)
  })
})

describe("createVisitAction", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    rpcMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("returns validation error when items or mechanicIds are empty without calling Supabase", async () => {
    const emptyItemsResult = await createVisitAction("veh-1", {
      visitDate: "2026-12-10",
      odometerKm: 85230,
      items: [],
      mechanicIds: ["mech-1"],
    })
    expect(emptyItemsResult.ok).toBe(false)
    expect(getUserMock).not.toHaveBeenCalled()

    const emptyMechanicsResult = await createVisitAction("veh-1", {
      visitDate: "2026-12-10",
      odometerKm: 85230,
      items: [{ categoryId: "cat-1" }],
      mechanicIds: [],
    })
    expect(emptyMechanicsResult.ok).toBe(false)
    expect(getUserMock).not.toHaveBeenCalled()
  })

  it("creates visit, items, and deduplicated mechanics and revalidates admin & public paths", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "mech-1" } },
      error: null,
    })
    const { visitsInsertSpy, itemsInsertSpy, mechanicsInsertSpy } =
      mockSupabaseForVisits({
        vehicle: { id: "veh-1", plate: "AB123CD" },
        categories: [{ id: "cat-1", archived_at: null }],
        profiles: [{ id: "mech-1" }, { id: "mech-2" }],
        insertVisitResult: { data: { id: "visit-123" }, error: null },
      })

    const result = await createVisitAction("veh-1", {
      visitDate: "2026-12-10",
      odometerKm: 70000,
      items: [
        {
          categoryId: "cat-1",
          description: " Cambio de aceite ",
          parts: " Elaion 5W-40 ",
        },
      ],
      mechanicIds: ["mech-1", "mech-2", "mech-1"],
      nextServiceKm: 80000,
      nextServiceDate: "2027-06-10",
      internalNote: " Revisar buje ",
    })

    expect(result).toEqual({
      ok: true,
      id: "visit-123",
      plate: "AB123CD",
    })
    expect(visitsInsertSpy).toHaveBeenCalledWith({
      vehicle_id: "veh-1",
      visit_date: "2026-12-10",
      odometer_km: 70000,
      next_service_km: 80000,
      next_service_date: "2027-06-10",
      internal_note: "Revisar buje",
    })
    expect(itemsInsertSpy).toHaveBeenCalledWith([
      {
        visit_id: "visit-123",
        position: 0,
        category_id: "cat-1",
        description: "Cambio de aceite",
        parts: "Elaion 5W-40",
      },
    ])
    expect(mechanicsInsertSpy).toHaveBeenCalledWith([
      { visit_id: "visit-123", profile_id: "mech-1" },
      { visit_id: "visit-123", profile_id: "mech-2" },
    ])
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos/AB123CD")
    expect(revalidatePathMock).toHaveBeenCalledWith("/historial/AB123CD")
  })
})

describe("updateVisitAction", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    rpcMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("atomically updates visit, items, and mechanics via update_visit RPC and revalidates paths", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "mech-1" } },
      error: null,
    })
    const {
      visitsUpdateSpy,
      itemsDeleteSpy,
      itemsInsertSpy,
      mechanicsDeleteSpy,
      mechanicsInsertSpy,
    } = mockSupabaseForVisits({
      existingVisit: {
        id: "visit-123",
        vehicle_id: "veh-1",
        vehicles: { id: "veh-1", plate: "AB123CD", deleted_at: null },
      },
      existingVisitItemCategories: [{ category_id: "cat-archived" }],
      categories: [
        { id: "cat-1", archived_at: null },
        { id: "cat-archived", archived_at: "2026-01-01T00:00:00Z" },
      ],
      profiles: [{ id: "mech-2" }],
    })
    rpcMock.mockResolvedValue({ data: "AB123CD", error: null })

    const result = await updateVisitAction("visit-123", {
      visitDate: "2026-12-11",
      odometerKm: 85500,
      items: [
        { categoryId: "cat-archived", description: "Frenos", parts: null },
        { categoryId: "cat-1", description: "Alineación", parts: "Bieletas" },
      ],
      mechanicIds: ["mech-2"],
      nextServiceKm: null,
      nextServiceDate: "",
      internalNote: null,
    })

    expect(result).toEqual({
      ok: true,
      id: "visit-123",
      plate: "AB123CD",
    })
    expect(rpcMock).toHaveBeenCalledWith("update_visit", {
      p_visit_id: "visit-123",
      p_visit_date: "2026-12-11",
      p_odometer_km: 85500,
      p_next_service_km: undefined,
      p_next_service_date: undefined,
      p_internal_note: undefined,
      p_items: [
        {
          position: 0,
          category_id: "cat-archived",
          description: "Frenos",
          parts: null,
        },
        {
          position: 1,
          category_id: "cat-1",
          description: "Alineación",
          parts: "Bieletas",
        },
      ],
      p_mechanic_ids: ["mech-2"],
    })
    expect(visitsUpdateSpy).not.toHaveBeenCalled()
    expect(itemsDeleteSpy).not.toHaveBeenCalled()
    expect(itemsInsertSpy).not.toHaveBeenCalled()
    expect(mechanicsDeleteSpy).not.toHaveBeenCalled()
    expect(mechanicsInsertSpy).not.toHaveBeenCalled()
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/visitas/visit-123")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos/AB123CD")
    expect(revalidatePathMock).toHaveBeenCalledWith("/historial/AB123CD")
  })

  it("returns NOT_FOUND when update_visit RPC raises P0002", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "mech-1" } },
      error: null,
    })
    mockSupabaseForVisits({
      existingVisit: {
        id: "visit-123",
        vehicle_id: "veh-1",
        vehicles: { id: "veh-1", plate: "AB123CD", deleted_at: null },
      },
      categories: [{ id: "cat-1", archived_at: null }],
      profiles: [{ id: "mech-2" }],
    })
    rpcMock.mockResolvedValue({
      data: null,
      error: { code: "P0002", message: "Visit not found" },
    })

    const result = await updateVisitAction("visit-123", {
      visitDate: "2026-12-11",
      odometerKm: 85500,
      items: [{ categoryId: "cat-1", description: "Alineación", parts: null }],
      mechanicIds: ["mech-2"],
    })

    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos la visita o fue eliminada.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })
})

describe("softDeleteVisitAction", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    rpcMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("soft-deletes via soft_delete_visit RPC and never calls hard delete or direct update", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "mech-1" } },
      error: null,
    })
    rpcMock.mockResolvedValue({ data: true, error: null })

    const result = await softDeleteVisitAction("visit-123", "AB123CD")

    expect(result).toEqual({ ok: true })
    expect(rpcMock).toHaveBeenCalledWith("soft_delete_visit", {
      p_visit_id: "visit-123",
    })
    expect(fromMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos/AB123CD")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/visitas/visit-123")
    expect(revalidatePathMock).toHaveBeenCalledWith("/historial/AB123CD")
  })

  it("returns NOT_FOUND when the RPC returns false", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "mech-1" } },
      error: null,
    })
    rpcMock.mockResolvedValue({ data: false, error: null })

    const result = await softDeleteVisitAction("missing-visit", "AB123CD")

    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos la visita o ya fue eliminada.",
    })
  })
})
