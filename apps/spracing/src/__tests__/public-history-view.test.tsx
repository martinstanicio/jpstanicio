import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { BusinessInfo } from "@workspace/business-info/queries"
import type { PublicVehicleHistory } from "@workspace/supabase"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { pushMock, toastErrorMock, toastSuccessMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccessMock,
    error: toastErrorMock,
  },
}))

import { HistoryShareButton } from "@/components/history-share-button"
import { PublicHistoryView } from "@/components/public-history-view"

const SAMPLE_BUSINESS: BusinessInfo = {
  slug: "spracing",
  name: "SP Racing",
  address: "Av. Warnes 1420, CABA",
  placeId: null,
  lat: null,
  lng: null,
  phone: "+54 11 4582-1940",
  whatsappNumber: "+54 9 11 4582-1940",
  whatsappMessage: "Hola SP Racing, quiero consultar por un service.",
  hours: [],
}

const SAMPLE_HISTORY: PublicVehicleHistory = {
  plate: "AB123CD",
  make: "Volkswagen",
  model: "Gol Trend",
  version: "1.6",
  year: 2017,
  next_service: {
    date: "2027-03-15",
    km: 95000,
  },
  visits: [
    {
      visit_date: "2026-11-12",
      odometer_km: 85230,
      items: [
        {
          category: "Service general",
          description:
            "Cambio de aceite sintético 5W-40 y reemplazo de filtros.",
          parts: "Aceite Elaion F50 5W-40, Kit filtros Mann",
        },
        {
          category: "Frenos",
          description: "Reemplazo de pastillas de freno delanteras.",
          parts: "Pastillas Bosch delanteras",
        },
      ],
    },
    {
      visit_date: "2026-05-18",
      odometer_km: 76900,
      items: [
        {
          category: "Distribución",
          description: "Cambio preventivo de kit completo de distribución.",
          parts: "Kit distribución SKF",
        },
      ],
    },
  ],
}

describe("PublicHistoryView", () => {
  beforeEach(() => {
    pushMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("renders found vehicle identity, upcoming next service badge, newest-first visits, and WhatsApp CTA", () => {
    render(
      <PublicHistoryView
        state={{ kind: "found", history: SAMPLE_HISTORY }}
        business={SAMPLE_BUSINESS}
        now={new Date("2026-12-01T15:00:00Z")}
      />
    )

    expect(
      screen.getByRole("img", { name: "Patente Mercosur AB 123 CD" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Volkswagen Gol Trend 1.6 · 2017" })
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "Registro verificado en SP Racing · Último ingreso: 12/11/2026 (85.230 km)"
      )
    ).toBeInTheDocument()

    expect(screen.getByText("15/03/2027 · 95.000 km")).toBeInTheDocument()
    expect(screen.getByText("Próximo")).toBeInTheDocument()
    expect(screen.queryByText("Vencido")).not.toBeInTheDocument()

    expect(
      screen.getByRole("heading", { name: "Historial · 2 visitas" })
    ).toBeInTheDocument()
    expect(screen.getByText("12/11/2026")).toBeInTheDocument()
    expect(screen.getByText("85.230 km")).toBeInTheDocument()
    expect(screen.getByText("Service general")).toBeInTheDocument()
    expect(screen.getByText("Frenos")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Aceite Elaion F50 5W-40, Kit filtros Mann, Pastillas Bosch delanteras"
      )
    ).toBeInTheDocument()

    const whatsappLink = screen.getByRole("link", { name: "WhatsApp" })
    expect(whatsappLink).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/5491145821940")
    )
  })

  it("renders destructive Vencido badge when next service date is overdue", () => {
    render(
      <PublicHistoryView
        state={{ kind: "found", history: SAMPLE_HISTORY }}
        business={SAMPLE_BUSINESS}
        now={new Date("2027-04-01T15:00:00Z")}
      />
    )

    expect(screen.getByText("Vencido")).toBeInTheDocument()
    expect(screen.queryByText("Próximo")).not.toBeInTheDocument()
  })

  it("renders not-found state with plate message, WhatsApp CTA, and search bar", async () => {
    const user = userEvent.setup()

    render(
      <PublicHistoryView
        state={{ kind: "not-found", plate: "AB123CD" }}
        business={SAMPLE_BUSINESS}
      />
    )

    expect(
      screen.getByText(/No encontramos registros para AB 123 CD en SP Racing/)
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "WhatsApp" })).toBeInTheDocument()

    const input = screen.getByPlaceholderText("Ej. ABC123")
    await user.type(input, "abc-123")
    await user.click(screen.getByRole("button", { name: "Buscar" }))
    expect(pushMock).toHaveBeenCalledWith("/historial/ABC123")
  })

  it("renders invalid plate state with search bar", () => {
    render(
      <PublicHistoryView
        state={{ kind: "invalid" }}
        business={SAMPLE_BUSINESS}
      />
    )

    expect(screen.getByText("Patente inválida")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Ej. ABC123")).toBeInTheDocument()
  })
})

describe("HistoryShareButton", () => {
  beforeEach(() => {
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("uses navigator.share when available", async () => {
    const user = userEvent.setup()
    const shareMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "share", {
      value: shareMock,
      configurable: true,
    })

    render(
      <HistoryShareButton
        plate="AB123CD"
        vehicleLabel="Volkswagen Gol Trend 1.6 · 2017"
      />
    )

    await user.click(screen.getByRole("button", { name: "Compartir" }))
    expect(shareMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Historial AB 123 CD · SP Racing",
      })
    )
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("falls back to clipboard copy and shows Link copiado toast when navigator.share is unavailable", async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    })
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    })

    render(
      <HistoryShareButton
        plate="AB123CD"
        vehicleLabel="Volkswagen Gol Trend 1.6 · 2017"
      />
    )

    await user.click(screen.getByRole("button", { name: "Compartir" }))

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1)
      expect(toastSuccessMock).toHaveBeenCalledWith("Link copiado")
    })
  })
})
