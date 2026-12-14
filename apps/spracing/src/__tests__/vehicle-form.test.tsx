import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  pushMock,
  refreshMock,
  replaceMock,
  createVehicleActionMock,
  updateVehicleActionMock,
  softDeleteVehicleActionMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
  replaceMock: vi.fn(),
  createVehicleActionMock: vi.fn(),
  updateVehicleActionMock: vi.fn(),
  softDeleteVehicleActionMock: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
    replace: replaceMock,
  }),
  usePathname: () => "/admin/vehiculos",
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/app/admin/vehiculos/actions", () => ({
  createVehicleAction: createVehicleActionMock,
  updateVehicleAction: updateVehicleActionMock,
  softDeleteVehicleAction: softDeleteVehicleActionMock,
}))

import { DeleteVehicleDialog } from "@/components/admin/delete-vehicle-dialog"
import { VehicleForm } from "@/components/admin/vehicle-form"
import { VehiclesTable } from "@/components/admin/vehicles-table"

const STANDARD_MAKES = [
  { id: "make-vw", name: "Volkswagen", is_locked: false, archived_at: null },
  { id: "make-other", name: "Otra", is_locked: true, archived_at: null },
]

describe("VehicleForm", () => {
  beforeEach(() => {
    pushMock.mockReset()
    refreshMock.mockReset()
    replaceMock.mockReset()
    createVehicleActionMock.mockReset()
    updateVehicleActionMock.mockReset()
    softDeleteVehicleActionMock.mockReset()
  })

  it("shows amber warning callout mentioning /historial/<OLD> when modifying plate on edit", async () => {
    const user = userEvent.setup()

    render(
      <VehicleForm
        mode="edit"
        makes={STANDARD_MAKES}
        initialVehicle={{
          id: "veh-1",
          plate: "AB123CD",
          makeId: "make-vw",
          makeOther: null,
          model: "Gol Trend",
          version: "1.6",
          year: 2017,
          vin: null,
          engine: null,
        }}
      />
    )

    expect(screen.queryByText(/\/historial\/AB123CD/)).not.toBeInTheDocument()

    const plateInput = screen.getByLabelText(/Patente/i)
    await user.clear(plateInput)
    await user.type(plateInput, "AC492LK")

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("/historial/AB123CD")
    })
  })

  it("reveals make_other input when selecting 'Otra'", async () => {
    const user = userEvent.setup()

    render(<VehicleForm mode="create" makes={STANDARD_MAKES} />)

    expect(
      screen.queryByLabelText(/Especificar marca/i)
    ).not.toBeInTheDocument()

    const selectTrigger = screen.getByRole("combobox", { name: /Marca/i })
    await user.click(selectTrigger)
    await user.click(await screen.findByRole("option", { name: "Otra" }))

    expect(screen.getByLabelText(/Especificar marca/i)).toBeInTheDocument()
  })

  it("renders duplicate plate conflict alert with link to existing vehicle", async () => {
    const user = userEvent.setup()
    createVehicleActionMock.mockResolvedValue({
      ok: false,
      code: "DUPLICATE_PLATE",
      error: "Ya existe un vehículo activo con la patente AB 123 CD.",
      conflictPlate: "AB123CD",
      existingVehicleHref: "/admin/vehiculos/AB123CD",
    })

    render(
      <VehicleForm
        mode="create"
        makes={STANDARD_MAKES}
        initialPlate="AB123CD"
      />
    )

    const selectTrigger = screen.getByRole("combobox", { name: /Marca/i })
    await user.click(selectTrigger)
    await user.click(await screen.findByRole("option", { name: "Volkswagen" }))
    await user.type(screen.getByLabelText(/^Modelo/i), "Gol Trend")
    await user.type(screen.getByLabelText(/^Año/i), "2017")
    await user.click(
      screen.getByRole("button", { name: "Guardar y registrar visita" })
    )

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Ya existe un vehículo activo con la patente AB 123 CD."
      )
    })
    expect(
      screen.getByRole("link", { name: /Ir al vehículo AB 123 CD/i })
    ).toHaveAttribute("href", "/admin/vehiculos/AB123CD")
  })

  it("redirects directly to /admin/visitas/nueva?patente=<PLATE> when created with prefilled initialPlate", async () => {
    const user = userEvent.setup()
    createVehicleActionMock.mockResolvedValue({
      ok: true,
      id: "veh-new",
      plate: "AC492LK",
    })

    render(
      <VehicleForm
        mode="create"
        makes={STANDARD_MAKES}
        initialPlate="AC492LK"
      />
    )

    const selectTrigger = screen.getByRole("combobox", { name: /Marca/i })
    await user.click(selectTrigger)
    await user.click(await screen.findByRole("option", { name: "Volkswagen" }))
    await user.type(screen.getByLabelText(/^Modelo/i), "Gol Trend")
    await user.type(screen.getByLabelText(/^Año/i), "2020")
    await user.click(
      screen.getByRole("button", { name: "Guardar y registrar visita" })
    )

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(
        "/admin/visitas/nueva?patente=AC492LK"
      )
    })
  })

  it("keeps 'Registrar vehículo' label and redirects to vehicle detail when created without initialPlate", async () => {
    const user = userEvent.setup()
    createVehicleActionMock.mockResolvedValue({
      ok: true,
      id: "veh-new",
      plate: "AC492LK",
    })

    render(<VehicleForm mode="create" makes={STANDARD_MAKES} />)

    await user.type(screen.getByLabelText(/Patente/i), "ac-492-lk")
    const selectTrigger = screen.getByRole("combobox", { name: /Marca/i })
    await user.click(selectTrigger)
    await user.click(await screen.findByRole("option", { name: "Volkswagen" }))
    await user.type(screen.getByLabelText(/^Modelo/i), "Gol Trend")
    await user.type(screen.getByLabelText(/^Año/i), "2020")
    await user.click(screen.getByRole("button", { name: "Registrar vehículo" }))

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/admin/vehiculos/AC492LK")
    })
  })
})

describe("DeleteVehicleDialog", () => {
  beforeEach(() => {
    pushMock.mockReset()
    refreshMock.mockReset()
    softDeleteVehicleActionMock.mockReset()
  })

  it("opens confirmation dialog and calls softDeleteVehicleAction on confirm", async () => {
    const user = userEvent.setup()
    softDeleteVehicleActionMock.mockResolvedValue({ ok: true })

    render(
      <DeleteVehicleDialog
        vehicleId="veh-1"
        plate="AB123CD"
        vehicleLabel="Volkswagen Gol Trend 1.6 · 2017"
      />
    )

    await user.click(screen.getByRole("button", { name: "Eliminar" }))
    expect(
      await screen.findByText("¿Eliminar vehículo AB 123 CD?")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }))

    await waitFor(() => {
      expect(softDeleteVehicleActionMock).toHaveBeenCalledWith(
        "veh-1",
        "AB123CD"
      )
      expect(pushMock).toHaveBeenCalledWith("/admin/vehiculos")
    })
  })
})

describe("VehiclesTable", () => {
  it("renders vehicles with overdue badge and pagination summary", () => {
    render(
      <VehiclesTable
        result={{
          items: [
            {
              id: "veh-1",
              plate: "AB123CD",
              make: "Volkswagen",
              model: "Gol Trend",
              version: "1.6",
              year: 2017,
              lastVisitDate: "2026-11-12",
              lastOdometerKm: 85230,
              nextServiceDate: "2026-11-01",
              nextServiceKm: 95000,
            },
          ],
          totalCount: 1,
          filteredCount: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1,
          query: "",
          sort: "last_visit",
          dir: "desc",
        }}
      />
    )

    expect(
      screen.getAllByText("Volkswagen Gol Trend 1.6 · 2017").length
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText("12/11/2026").length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText("85.230 km").length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getAllByText("Vencido · 01/11/2026").length
    ).toBeGreaterThanOrEqual(1)
    expect(
      screen.getAllByText("Mostrando 1–1 de 1").length
    ).toBeGreaterThanOrEqual(1)
  })
})
