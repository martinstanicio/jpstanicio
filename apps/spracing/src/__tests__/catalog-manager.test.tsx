import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { refreshMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

import { CatalogManager } from "@/components/admin/catalog-manager"
import type { CatalogItem } from "@/lib/catalog"

const MAKES_FIXTURE: CatalogItem[] = [
  {
    id: "make-vw",
    name: "Volkswagen",
    sortOrder: 1,
    isLocked: false,
    archivedAt: null,
  },
  {
    id: "make-ford",
    name: "Ford",
    sortOrder: 2,
    isLocked: false,
    archivedAt: null,
  },
  {
    id: "make-otra",
    name: "Otra",
    sortOrder: 999,
    isLocked: true,
    archivedAt: null,
  },
  {
    id: "make-rover",
    name: "Rover",
    sortOrder: 20,
    isLocked: false,
    archivedAt: "2026-01-01T00:00:00.000Z",
  },
]

describe("CatalogManager", () => {
  beforeEach(() => {
    refreshMock.mockReset()
  })

  it("shows locked indicator on 'Otra' and omits rename/archive controls for it", () => {
    render(
      <CatalogManager
        kind="makes"
        initialItems={MAKES_FIXTURE}
        onCreate={vi.fn()}
        onRename={vi.fn()}
        onReorder={vi.fn()}
        onArchive={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    const otraRow = screen.getByText("Otra").closest("li")
    expect(otraRow).not.toBeNull()
    if (otraRow) {
      const scoped = within(otraRow)
      expect(scoped.getByText("Protegida")).toBeInTheDocument()
      expect(
        scoped.queryByRole("button", { name: /Renombrar/i })
      ).not.toBeInTheDocument()
      expect(
        scoped.queryByRole("button", { name: /Archivar/i })
      ).not.toBeInTheDocument()
    }

    const vwRow = screen.getByText("Volkswagen").closest("li")
    expect(vwRow).not.toBeNull()
    if (vwRow) {
      const scoped = within(vwRow)
      expect(
        scoped.getByRole("button", { name: /Renombrar/i })
      ).toBeInTheDocument()
      expect(
        scoped.getByRole("button", { name: /Archivar/i })
      ).toBeInTheDocument()
    }
  })

  it("creates a new item and shows friendly server error alert on duplicate", async () => {
    const user = userEvent.setup()
    const onCreate = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        code: "DUPLICATE",
        error: "Ya existe una marca con ese nombre.",
      })
      .mockResolvedValueOnce({
        ok: true,
        item: {
          id: "make-subaru",
          name: "Subaru",
          sortOrder: 3,
          isLocked: false,
          archivedAt: null,
        },
      })

    render(
      <CatalogManager
        kind="makes"
        initialItems={MAKES_FIXTURE}
        onCreate={onCreate}
        onRename={vi.fn()}
        onReorder={vi.fn()}
        onArchive={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    const input = screen.getByLabelText("Nueva marca")
    await user.type(input, "Ford")
    await user.click(screen.getByRole("button", { name: "Nueva marca" }))

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Ya existe una marca con ese nombre."
      )
    })

    await user.clear(input)
    await user.type(input, "  Subaru  ")
    await user.click(screen.getByRole("button", { name: "Nueva marca" }))

    await waitFor(() => {
      expect(onCreate).toHaveBeenLastCalledWith({ name: "Subaru" })
      expect(screen.getByText("Subaru")).toBeInTheDocument()
    })
  })

  it("supports inline rename, up/down reorder, and archive/restore tabs", async () => {
    const user = userEvent.setup()
    const onRename = vi.fn().mockResolvedValue({
      ok: true,
      item: {
        id: "make-vw",
        name: "VW",
        sortOrder: 1,
        isLocked: false,
        archivedAt: null,
      },
    })
    const onReorder = vi.fn().mockResolvedValue({ ok: true })
    const onArchive = vi.fn().mockResolvedValue({
      ok: true,
      id: "make-ford",
      archivedAt: "2026-02-01T00:00:00.000Z",
    })
    const onRestore = vi.fn().mockResolvedValue({
      ok: true,
      id: "make-rover",
    })

    render(
      <CatalogManager
        kind="makes"
        initialItems={MAKES_FIXTURE}
        onCreate={vi.fn()}
        onRename={onRename}
        onReorder={onReorder}
        onArchive={onArchive}
        onRestore={onRestore}
      />
    )

    // Inline rename Volkswagen -> VW
    const vwRow = screen.getByText("Volkswagen").closest("li")!
    await user.click(within(vwRow).getByRole("button", { name: /Renombrar/i }))
    const renameInput = screen.getByLabelText("Nuevo nombre para Volkswagen")
    await user.clear(renameInput)
    await user.type(renameInput, "VW")
    await user.click(screen.getByRole("button", { name: "Guardar" }))

    await waitFor(() => {
      expect(onRename).toHaveBeenCalledWith("make-vw", { name: "VW" })
      expect(screen.getByText("VW")).toBeInTheDocument()
    })

    // Reorder Ford up (index 1 -> index 0)
    await user.click(screen.getByRole("button", { name: "Bajar VW" }))
    await waitFor(() => {
      expect(onReorder).toHaveBeenCalledWith([
        "make-ford",
        "make-vw",
        "make-otra",
        "make-rover",
      ])
    })

    // Archive Ford
    const fordRow = screen.getByText("Ford").closest("li")!
    await user.click(within(fordRow).getByRole("button", { name: /Archivar/i }))
    await waitFor(() => {
      expect(onArchive).toHaveBeenCalledWith("make-ford")
      expect(
        screen.getByRole("tab", { name: "Archivados (2)" })
      ).toBeInTheDocument()
    })

    // Switch to Archivados tab and restore Rover
    await user.click(screen.getByRole("tab", { name: "Archivados (2)" }))
    const roverRow = screen.getByText("Rover").closest("li")!
    await user.click(
      within(roverRow).getByRole("button", { name: /Restaurar/i })
    )
    await waitFor(() => {
      expect(onRestore).toHaveBeenCalledWith("make-rover")
      expect(
        screen.getByRole("tab", { name: "Activos (3)" })
      ).toBeInTheDocument()
    })
  })
})
