import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  pushMock,
  refreshMock,
  createVisitActionMock,
  updateVisitActionMock,
  softDeleteVisitActionMock,
  toastSuccessMock,
  toastErrorMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
  createVisitActionMock: vi.fn(),
  updateVisitActionMock: vi.fn(),
  softDeleteVisitActionMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccessMock,
    error: toastErrorMock,
  },
}))

vi.mock("@/app/admin/visitas/actions", () => ({
  createVisitAction: createVisitActionMock,
  updateVisitAction: updateVisitActionMock,
  softDeleteVisitAction: softDeleteVisitActionMock,
}))

import { DeleteVisitDialog } from "@/components/admin/delete-visit-dialog"
import { VisitForm } from "@/components/admin/visit-form"

const VEHICLE_CONTEXT = {
  id: "veh-1",
  plate: "AB123CD",
  makeName: "Volkswagen",
  model: "Gol Trend",
  version: "1.6",
  year: 2017,
  lastOdometerKm: 76900,
  lastVisitDate: "2026-10-01",
}

const CATEGORIES = [
  { id: "cat-1", name: "Service general", archived_at: null },
  { id: "cat-2", name: "Frenos", archived_at: null },
]

const MECHANICS = [
  { id: "mech-1", displayName: "Juan Pérez" },
  { id: "mech-2", displayName: "Carlos Gómez" },
]

describe("VisitForm", () => {
  beforeEach(() => {
    pushMock.mockReset()
    refreshMock.mockReset()
    createVisitActionMock.mockReset()
    updateVisitActionMock.mockReset()
    softDeleteVisitActionMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("renders vehicle banner, internal note privacy label, and defaults mechanic chip to current user", () => {
    render(
      <VisitForm
        mode="create"
        vehicle={VEHICLE_CONTEXT}
        categories={CATEGORIES}
        mechanics={MECHANICS}
        currentUserId="mech-1"
      />
    )

    expect(screen.getByText("AB 123 CD")).toBeInTheDocument()
    expect(
      screen.getByText("Volkswagen Gol Trend 1.6 · 2017")
    ).toBeInTheDocument()
    expect(screen.getByText("Último km: 76.900")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Solo visible para el personal · No se muestra al público"
      )
    ).toBeInTheDocument()

    expect(screen.getByRole("button", { name: "Juan Pérez" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(
      screen.getByRole("button", { name: "Carlos Gómez" })
    ).toHaveAttribute("aria-pressed", "false")
  })

  it("shows non-blocking lower odometer warning and allows saving with toast and redirect", async () => {
    const user = userEvent.setup()
    createVisitActionMock.mockResolvedValue({
      ok: true,
      id: "visit-1",
      plate: "AB123CD",
    })

    render(
      <VisitForm
        mode="create"
        vehicle={VEHICLE_CONTEXT}
        categories={CATEGORIES}
        mechanics={MECHANICS}
        currentUserId="mech-1"
      />
    )

    const kmInput = screen.getByLabelText("Kilometraje", {
      selector: 'input[name="odometerKm"]',
    })
    await user.type(kmInput, "70000")

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Kilometraje menor al último registrado"
    )

    const categoryTrigger = screen.getByRole("combobox", {
      name: /Categoría del trabajo 1/i,
    })
    await user.click(categoryTrigger)
    await user.click(
      await screen.findByRole("option", { name: "Service general" })
    )

    await user.click(screen.getByRole("button", { name: "Guardar visita" }))

    await waitFor(() => {
      expect(createVisitActionMock).toHaveBeenCalledWith(
        "veh-1",
        expect.objectContaining({
          odometerKm: 70000,
          mechanicIds: ["mech-1"],
          items: [
            {
              categoryId: "cat-1",
              description: null,
              parts: null,
            },
          ],
        })
      )
    })

    expect(toastSuccessMock).toHaveBeenCalledTimes(1)
    const [toastMessage, toastOptions] = toastSuccessMock.mock.calls[0] as [
      string,
      { action?: { label: string } },
    ]
    expect(toastMessage).toBe("Visita registrada")
    expect(toastOptions.action?.label).toBe("Ver página pública")
    expect(pushMock).toHaveBeenCalledWith("/admin/vehiculos/AB123CD")
  })

  it("allows adding and removing work item cards", async () => {
    const user = userEvent.setup()

    render(
      <VisitForm
        mode="create"
        vehicle={VEHICLE_CONTEXT}
        categories={CATEGORIES}
        mechanics={MECHANICS}
        currentUserId="mech-1"
      />
    )

    expect(
      screen.getByRole("button", { name: "Eliminar trabajo 1" })
    ).toBeDisabled()

    await user.click(screen.getByRole("button", { name: /Agregar trabajo/i }))

    expect(
      screen.getByRole("combobox", { name: /Categoría del trabajo 2/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Eliminar trabajo 1" })
    ).toBeEnabled()

    await user.click(screen.getByRole("button", { name: "Eliminar trabajo 2" }))

    expect(
      screen.queryByRole("combobox", { name: /Categoría del trabajo 2/i })
    ).not.toBeInTheDocument()
  })
})

describe("DeleteVisitDialog", () => {
  beforeEach(() => {
    pushMock.mockReset()
    refreshMock.mockReset()
    softDeleteVisitActionMock.mockReset()
  })

  it("opens confirmation dialog and calls softDeleteVisitAction on confirm", async () => {
    const user = userEvent.setup()
    softDeleteVisitActionMock.mockResolvedValue({ ok: true })

    render(
      <DeleteVisitDialog
        visitId="visit-1"
        plate="AB123CD"
        visitDate="2026-12-10"
      />
    )

    await user.click(screen.getByRole("button", { name: "Eliminar" }))
    expect(
      await screen.findByText("¿Eliminar visita del 10/12/2026?")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Eliminar visita" }))

    await waitFor(() => {
      expect(softDeleteVisitActionMock).toHaveBeenCalledWith(
        "visit-1",
        "AB123CD"
      )
      expect(pushMock).toHaveBeenCalledWith("/admin/vehiculos/AB123CD")
    })
  })
})
