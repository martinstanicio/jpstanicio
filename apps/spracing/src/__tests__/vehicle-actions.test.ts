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
  createVehicleAction,
  softDeleteVehicleAction,
  updateVehicleAction,
} from "@/app/admin/vehiculos/actions"
import { hasPlateChanged } from "@/lib/vehicles"

type VehicleMakesQueryConfig = {
  data: {
    id: string
    name: string
    is_locked: boolean
    archived_at?: string | null
  } | null
  error?: { message: string } | null
}

type VehiclesQueryMockConfig = {
  existingByPlate?: { id: string; plate: string } | null
  existingById?: { id: string; plate: string } | null
  insertResult?: {
    data: { id: string; plate: string } | null
    error: { code?: string; message: string } | null
  }
  updateResult?: {
    data: { id: string; plate: string } | null
    error: { code?: string; message: string } | null
  }
}

function mockSupabaseTables(
  makeConfig: VehicleMakesQueryConfig,
  vehiclesConfig: VehiclesQueryMockConfig = {}
) {
  const deleteSpy = vi.fn()
  const insertSpy = vi.fn(() => ({
    select: () => ({
      single: () =>
        Promise.resolve(
          vehiclesConfig.insertResult ?? {
            data: { id: "veh-new", plate: "AB123CD" },
            error: null,
          }
        ),
    }),
  }))
  const updateSpy = vi.fn(() => ({
    eq: () => ({
      is: () => ({
        select: () => ({
          single: () =>
            Promise.resolve(
              vehiclesConfig.updateResult ?? {
                data: { id: "veh-1", plate: "AB123CD" },
                error: null,
              }
            ),
        }),
      }),
    }),
  }))

  fromMock.mockImplementation((table: string) => {
    if (table === "vehicle_makes") {
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: () =>
              Promise.resolve({
                data: makeConfig.data,
                error: makeConfig.error ?? null,
              }),
          }),
        }),
      }
    }

    if (table === "vehicles") {
      return {
        select: () => ({
          eq: (column: string) => {
            if (column === "id") {
              return {
                is: () => ({
                  maybeSingle: () =>
                    Promise.resolve({
                      data: vehiclesConfig.existingById ?? null,
                      error: null,
                    }),
                }),
              }
            }
            return {
              is: () => ({
                maybeSingle: () =>
                  Promise.resolve({
                    data: vehiclesConfig.existingByPlate ?? null,
                    error: null,
                  }),
              }),
              neq: () => ({
                is: () => ({
                  maybeSingle: () =>
                    Promise.resolve({
                      data: vehiclesConfig.existingByPlate ?? null,
                      error: null,
                    }),
                }),
              }),
            }
          },
        }),
        insert: insertSpy,
        update: updateSpy,
        delete: deleteSpy,
      }
    }

    throw new Error(`Unexpected table: ${table}`)
  })

  return { deleteSpy, insertSpy, updateSpy }
}

describe("hasPlateChanged", () => {
  it("ignores formatting and casing differences for the same canonical plate", () => {
    expect(hasPlateChanged("AB123CD", " ab-123-cd ")).toBe(false)
    expect(hasPlateChanged("ABC123", "abc 123")).toBe(false)
  })

  it("detects when the canonical plate changed", () => {
    expect(hasPlateChanged("AB123CD", "AC492LK")).toBe(true)
    expect(hasPlateChanged("AB123CD", "ac-492-lk")).toBe(true)
  })

  it("returns false when either plate is empty", () => {
    expect(hasPlateChanged("AB123CD", "")).toBe(false)
    expect(hasPlateChanged("", "AB123CD")).toBe(false)
  })
})

describe("createVehicleAction", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    rpcMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("returns validation error when plate is invalid without calling Supabase", async () => {
    const result = await createVehicleAction({
      plate: "12345",
      makeId: "make-vw",
      makeName: "Volkswagen",
      model: "Gol Trend",
      year: 2017,
    })

    expect(result.ok).toBe(false)
    expect(getUserMock).not.toHaveBeenCalled()
  })

  it("returns structured conflict error with existing plate link when active plate already exists", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    const { insertSpy } = mockSupabaseTables(
      { data: { id: "make-vw", name: "Volkswagen", is_locked: false } },
      { existingByPlate: { id: "veh-existing", plate: "AB123CD" } }
    )

    const result = await createVehicleAction({
      plate: "ab-123-cd",
      makeId: "make-vw",
      makeName: "Volkswagen",
      model: "Gol Trend",
      year: 2017,
    })

    expect(insertSpy).not.toHaveBeenCalled()
    expect(result).toEqual({
      ok: false,
      code: "DUPLICATE_PLATE",
      error: "Ya existe un vehículo activo con la patente AB 123 CD.",
      conflictPlate: "AB123CD",
      existingVehicleHref: "/admin/vehiculos/AB123CD",
    })
  })

  it("creates vehicle with normalized plate and revalidates admin & public paths", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    const { insertSpy } = mockSupabaseTables(
      { data: { id: "make-vw", name: "Volkswagen", is_locked: false } },
      {
        existingByPlate: null,
        insertResult: { data: { id: "veh-1", plate: "AB123CD" }, error: null },
      }
    )

    const result = await createVehicleAction({
      plate: "ab 123 cd",
      makeId: "make-vw",
      makeName: "Volkswagen",
      makeOther: "Ignorado",
      model: " Gol Trend ",
      version: " 1.6 ",
      year: 2017,
      vin: " 9BWAB45U ",
      engine: " 1.6 MSI ",
    })

    expect(insertSpy).toHaveBeenCalledWith({
      plate: "AB123CD",
      make_id: "make-vw",
      make_other: null,
      model: "Gol Trend",
      version: "1.6",
      year: 2017,
      vin: "9BWAB45U",
      engine: "1.6 MSI",
    })
    expect(result).toEqual({
      ok: true,
      id: "veh-1",
      plate: "AB123CD",
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos")
    expect(revalidatePathMock).toHaveBeenCalledWith("/historial/AB123CD")
  })
})

describe("updateVehicleAction", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    rpcMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("flags hasPlateChanged when the canonical plate changes and revalidates both old and new public paths", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    mockSupabaseTables(
      { data: { id: "make-vw", name: "Volkswagen", is_locked: false } },
      {
        existingById: { id: "veh-1", plate: "AB123CD" },
        existingByPlate: null,
        updateResult: { data: { id: "veh-1", plate: "AC492LK" }, error: null },
      }
    )

    const result = await updateVehicleAction("veh-1", {
      plate: "ac 492 lk",
      makeId: "make-vw",
      makeName: "Volkswagen",
      model: "Gol Trend",
      year: 2017,
    })

    expect(result).toEqual({
      ok: true,
      id: "veh-1",
      plate: "AC492LK",
      previousPlate: "AB123CD",
      hasPlateChanged: true,
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/historial/AB123CD")
    expect(revalidatePathMock).toHaveBeenCalledWith("/historial/AC492LK")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos/AB123CD")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos/AC492LK")
  })

  it("returns structured conflict error when changing plate to an existing active vehicle", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    const { updateSpy } = mockSupabaseTables(
      { data: { id: "make-vw", name: "Volkswagen", is_locked: false } },
      {
        existingById: { id: "veh-1", plate: "AB123CD" },
        existingByPlate: { id: "veh-2", plate: "AE209RT" },
      }
    )

    const result = await updateVehicleAction("veh-1", {
      plate: "AE209RT",
      makeId: "make-vw",
      makeName: "Volkswagen",
      model: "Gol Trend",
      year: 2017,
    })

    expect(updateSpy).not.toHaveBeenCalled()
    expect(result).toEqual({
      ok: false,
      code: "DUPLICATE_PLATE",
      error: "Ya existe un vehículo activo con la patente AE 209 RT.",
      conflictPlate: "AE209RT",
      existingVehicleHref: "/admin/vehiculos/AE209RT",
    })
  })
})

describe("softDeleteVehicleAction", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    rpcMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("soft-deletes via soft_delete_vehicle RPC and never calls hard delete", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    const { deleteSpy } = mockSupabaseTables({
      data: { id: "make-vw", name: "Volkswagen", is_locked: false },
    })
    rpcMock.mockResolvedValue({ data: true, error: null })

    const result = await softDeleteVehicleAction("veh-1", "AB123CD")

    expect(result).toEqual({ ok: true })
    expect(rpcMock).toHaveBeenCalledWith("soft_delete_vehicle", {
      p_vehicle_id: "veh-1",
    })
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(fromMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos")
    expect(revalidatePathMock).toHaveBeenCalledWith("/historial/AB123CD")
  })

  it("returns an error when the RPC returns false", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    rpcMock.mockResolvedValue({ data: false, error: null })

    const result = await softDeleteVehicleAction("missing-id")

    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos el vehículo o ya fue eliminado.",
    })
  })
})
