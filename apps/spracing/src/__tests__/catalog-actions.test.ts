import { beforeEach, describe, expect, it, vi } from "vitest"

const { getUserMock, fromMock, revalidatePathMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  fromMock: vi.fn(),
  revalidatePathMock: vi.fn(),
}))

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
    })
  ),
}))

import {
  archiveWorkCategoryAction,
  createWorkCategoryAction,
  renameWorkCategoryAction,
  reorderWorkCategoriesAction,
  restoreWorkCategoryAction,
} from "@/app/admin/categorias/actions"
import {
  archiveVehicleMakeAction,
  createVehicleMakeAction,
  renameVehicleMakeAction,
  reorderVehicleMakesAction,
  restoreVehicleMakeAction,
} from "@/app/admin/marcas/actions"

type CatalogRowMock = {
  id: string
  name: string
  sort_order: number
  is_locked?: boolean
  archived_at: string | null
}

type CatalogTableMockConfig = {
  rows: CatalogRowMock[]
  insertResult?: {
    data: CatalogRowMock | null
    error: { code?: string; message: string } | null
  }
  updateResult?: {
    data: CatalogRowMock | null
    error: { code?: string; message: string } | null
  }
}

function mockCatalogTable(
  expectedTable: "work_categories" | "vehicle_makes",
  config: CatalogTableMockConfig
) {
  const deleteSpy = vi.fn()
  const insertPayloads: Array<Record<string, unknown>> = []
  const updatePayloads: Array<{
    id?: string
    payload: Record<string, unknown>
  }> = []

  const insertSpy = vi.fn((payload: Record<string, unknown>) => {
    insertPayloads.push(payload)
    return {
      select: () => ({
        single: () =>
          Promise.resolve(
            config.insertResult ?? {
              data: {
                id: "new-item-1",
                name: typeof payload.name === "string" ? payload.name : "",
                sort_order: Number(payload.sort_order ?? 1),
                is_locked: false,
                archived_at: null,
              },
              error: null,
            }
          ),
      }),
    }
  })

  const updateSpy = vi.fn((payload: Record<string, unknown>) => {
    const buildResultChain = (targetId?: string) => ({
      is: () => ({
        select: () => ({
          maybeSingle: () =>
            Promise.resolve(
              config.updateResult ?? {
                data: {
                  ...(config.rows.find((row) => row.id === targetId) ?? {
                    id: targetId ?? "item-1",
                    name: "Actualizado",
                    sort_order: 1,
                    is_locked: false,
                    archived_at: null,
                  }),
                  ...payload,
                },
                error: null,
              }
            ),
        }),
      }),
      select: () => ({
        single: () =>
          Promise.resolve(
            config.updateResult ?? {
              data: {
                ...(config.rows.find((row) => row.id === targetId) ?? {
                  id: targetId ?? "item-1",
                  name: "Actualizado",
                  sort_order: 1,
                  is_locked: false,
                  archived_at: null,
                }),
                ...payload,
              },
              error: null,
            }
          ),
        maybeSingle: () =>
          Promise.resolve(
            config.updateResult ?? {
              data: {
                ...(config.rows.find((row) => row.id === targetId) ?? {
                  id: targetId ?? "item-1",
                  name: "Actualizado",
                  sort_order: 1,
                  is_locked: false,
                  archived_at: null,
                }),
                ...payload,
              },
              error: null,
            }
          ),
      }),
      then: (
        onFulfilled?: (value: { error: null }) => unknown,
        onRejected?: (reason: unknown) => unknown
      ) => Promise.resolve({ error: null }).then(onFulfilled, onRejected),
    })

    return {
      eq: (_col: string, targetId: string) => {
        updatePayloads.push({ id: targetId, payload })
        return buildResultChain(targetId)
      },
    }
  })

  fromMock.mockImplementation((table: string) => {
    if (table !== expectedTable) {
      throw new Error(`Unexpected table: ${table}`)
    }

    return {
      select: () => ({
        eq: (_col: string, id: string) => ({
          maybeSingle: () =>
            Promise.resolve({
              data: config.rows.find((row) => row.id === id) ?? null,
              error: null,
            }),
        }),
        order: () =>
          Promise.resolve({
            data: config.rows,
            error: null,
          }),
        then: (
          onFulfilled?: (value: {
            data: CatalogRowMock[]
            error: null
          }) => unknown,
          onRejected?: (reason: unknown) => unknown
        ) =>
          Promise.resolve({
            data: config.rows,
            error: null,
          }).then(onFulfilled, onRejected),
      }),
      insert: insertSpy,
      update: updateSpy,
      delete: deleteSpy,
    }
  })

  return {
    deleteSpy,
    insertSpy,
    updateSpy,
    insertPayloads,
    updatePayloads,
  }
}

describe("vehicle_makes catalog actions", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    revalidatePathMock.mockReset()
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
  })

  it("rejects renaming locked make 'Otra' (is_locked = true) and does not mutate the row", async () => {
    const { updateSpy, deleteSpy } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-vw",
          name: "Volkswagen",
          sort_order: 1,
          is_locked: false,
          archived_at: null,
        },
        {
          id: "make-otra",
          name: "Otra",
          sort_order: 999,
          is_locked: true,
          archived_at: null,
        },
      ],
    })

    const result = await renameVehicleMakeAction("make-otra", {
      name: "Otras marcas",
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe("LOCKED")
      expect(result.error).toMatch(/Otra/i)
    }
    expect(updateSpy).not.toHaveBeenCalled()
    expect(deleteSpy).not.toHaveBeenCalled()
  })

  it("rejects archiving locked make 'Otra' (is_locked = true) and does not mutate the row", async () => {
    const { updateSpy, deleteSpy } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-otra",
          name: "Otra",
          sort_order: 999,
          is_locked: true,
          archived_at: null,
        },
      ],
    })

    const result = await archiveVehicleMakeAction("make-otra")

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe("LOCKED")
      expect(result.error).toMatch(/Otra/i)
    }
    expect(updateSpy).not.toHaveBeenCalled()
    expect(deleteSpy).not.toHaveBeenCalled()
  })

  it("returns a friendly Spanish validation error on duplicate make name (case-insensitive)", async () => {
    const { insertSpy } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-ford",
          name: "Ford",
          sort_order: 2,
          is_locked: false,
          archived_at: null,
        },
        {
          id: "make-otra",
          name: "Otra",
          sort_order: 999,
          is_locked: true,
          archived_at: null,
        },
      ],
    })

    const result = await createVehicleMakeAction({ name: "  ford  " })

    expect(result).toEqual({
      ok: false,
      code: "DUPLICATE",
      error: "Ya existe una marca con ese nombre.",
    })
    expect(insertSpy).not.toHaveBeenCalled()
  })

  it("returns a friendly Spanish error when renaming a make to an existing name", async () => {
    const { updateSpy } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-vw",
          name: "Volkswagen",
          sort_order: 1,
          is_locked: false,
          archived_at: null,
        },
        {
          id: "make-ford",
          name: "Ford",
          sort_order: 2,
          is_locked: false,
          archived_at: null,
        },
      ],
    })

    const result = await renameVehicleMakeAction("make-vw", { name: "FORD" })

    expect(result).toEqual({
      ok: false,
      code: "DUPLICATE",
      error: "Ya existe una marca con ese nombre.",
    })
    expect(updateSpy).not.toHaveBeenCalled()
  })

  it("archives a non-locked make by setting archived_at without calling delete", async () => {
    const { updatePayloads, deleteSpy } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-chery",
          name: "Chery",
          sort_order: 17,
          is_locked: false,
          archived_at: null,
        },
      ],
    })

    const result = await archiveVehicleMakeAction("make-chery")

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.id).toBe("make-chery")
      expect(typeof result.archivedAt).toBe("string")
      expect(result.archivedAt.length).toBeGreaterThan(0)
    }
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(updatePayloads).toHaveLength(1)
    expect(updatePayloads[0]?.id).toBe("make-chery")
    expect(typeof updatePayloads[0]?.payload.archived_at).toBe("string")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/marcas")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/vehiculos/nuevo")
  })

  it("creates a new make before locked 'Otra' sort_order and trims the name", async () => {
    const { insertPayloads } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-vw",
          name: "Volkswagen",
          sort_order: 1,
          is_locked: false,
          archived_at: null,
        },
        {
          id: "make-otra",
          name: "Otra",
          sort_order: 999,
          is_locked: true,
          archived_at: null,
        },
      ],
    })

    const result = await createVehicleMakeAction({ name: "  Subaru  " })

    expect(result.ok).toBe(true)
    expect(insertPayloads).toEqual([
      {
        name: "Subaru",
        sort_order: 2,
      },
    ])
  })

  it("restores an archived make by clearing archived_at", async () => {
    const { updatePayloads, deleteSpy } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-chery",
          name: "Chery",
          sort_order: 17,
          is_locked: false,
          archived_at: "2026-01-10T12:00:00.000Z",
        },
      ],
    })

    const result = await restoreVehicleMakeAction("make-chery")

    expect(result).toEqual({ ok: true, id: "make-chery" })
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(updatePayloads).toEqual([
      { id: "make-chery", payload: { archived_at: null } },
    ])
  })

  it("reorders vehicle makes including locked 'Otra' by updating only sort_order", async () => {
    const { updatePayloads } = mockCatalogTable("vehicle_makes", {
      rows: [
        {
          id: "make-vw",
          name: "Volkswagen",
          sort_order: 1,
          is_locked: false,
          archived_at: null,
        },
        {
          id: "make-otra",
          name: "Otra",
          sort_order: 999,
          is_locked: true,
          archived_at: null,
        },
      ],
    })

    const result = await reorderVehicleMakesAction(["make-otra", "make-vw"])

    expect(result).toEqual({ ok: true })
    expect(updatePayloads).toEqual([
      { id: "make-otra", payload: { sort_order: 1 } },
      { id: "make-vw", payload: { sort_order: 2 } },
    ])
  })
})

describe("work_categories catalog actions", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    fromMock.mockReset()
    revalidatePathMock.mockReset()
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
  })

  it("rejects blank category name with Spanish validation error before hitting Supabase", async () => {
    const result = await createWorkCategoryAction({ name: "   " })

    expect(result).toEqual({
      ok: false,
      code: "VALIDATION",
      error: "Ingresá un nombre",
    })
    expect(fromMock).not.toHaveBeenCalled()
  })

  it("rejects duplicate category name with friendly Spanish validation error", async () => {
    const { insertSpy } = mockCatalogTable("work_categories", {
      rows: [
        {
          id: "cat-frenos",
          name: "Frenos",
          sort_order: 2,
          archived_at: null,
        },
      ],
    })

    const result = await createWorkCategoryAction({ name: "frenos" })

    expect(result).toEqual({
      ok: false,
      code: "DUPLICATE",
      error: "Ya existe una categoría con ese nombre.",
    })
    expect(insertSpy).not.toHaveBeenCalled()
  })

  it("maps Postgres 23505 unique constraint error to friendly Spanish duplicate error", async () => {
    mockCatalogTable("work_categories", {
      rows: [],
      insertResult: {
        data: null,
        error: { code: "23505", message: "duplicate key value" },
      },
    })

    const result = await createWorkCategoryAction({ name: "Tren delantero" })

    expect(result).toEqual({
      ok: false,
      code: "DUPLICATE",
      error: "Ya existe una categoría con ese nombre.",
    })
  })

  it("archives a work category by setting archived_at without deleting", async () => {
    const { updatePayloads, deleteSpy } = mockCatalogTable("work_categories", {
      rows: [
        {
          id: "cat-frenos",
          name: "Frenos",
          sort_order: 2,
          archived_at: null,
        },
      ],
    })

    const result = await archiveWorkCategoryAction("cat-frenos")

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.id).toBe("cat-frenos")
      expect(typeof result.archivedAt).toBe("string")
    }
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(updatePayloads).toHaveLength(1)
    expect(typeof updatePayloads[0]?.payload.archived_at).toBe("string")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/categorias")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/visitas/nueva")
  })

  it("renames and restores a work category and reorders categories", async () => {
    const { updatePayloads } = mockCatalogTable("work_categories", {
      rows: [
        {
          id: "cat-1",
          name: "Frenos",
          sort_order: 1,
          archived_at: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "cat-2",
          name: "Motor",
          sort_order: 2,
          archived_at: null,
        },
      ],
    })

    const renameRes = await renameWorkCategoryAction("cat-2", {
      name: "  Motor y tapa  ",
    })
    expect(renameRes.ok).toBe(true)

    const restoreRes = await restoreWorkCategoryAction("cat-1")
    expect(restoreRes).toEqual({ ok: true, id: "cat-1" })

    const reorderRes = await reorderWorkCategoriesAction(["cat-2", "cat-1"])
    expect(reorderRes).toEqual({ ok: true })
    expect(updatePayloads).toContainEqual({
      id: "cat-2",
      payload: { name: "Motor y tapa" },
    })
    expect(updatePayloads).toContainEqual({
      id: "cat-1",
      payload: { archived_at: null },
    })
  })
})
