import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  saveBusinessInfoActionMock,
  signOutActionMock,
  toastErrorMock,
  toastInfoMock,
  toastSuccessMock,
  updateDisplayNameActionMock,
} = vi.hoisted(() => ({
  saveBusinessInfoActionMock: vi.fn(),
  updateDisplayNameActionMock: vi.fn(),
  signOutActionMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastInfoMock: vi.fn(),
}))

vi.mock("../actions", () => ({
  saveBusinessInfoAction: saveBusinessInfoActionMock,
  updateDisplayNameAction: updateDisplayNameActionMock,
}))

vi.mock("@workspace/auth/actions", () => ({
  signOutAction: signOutActionMock,
}))

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccessMock,
    error: toastErrorMock,
    info: toastInfoMock,
  },
}))

import { AccountSettingsForm } from "../account-settings-form"
import { BusinessInfoEditor } from "../business-info-editor"
import { ContactHoursSection } from "../contact-hours-section"
import { LocationSection } from "../location-section"
import type { BusinessInfo } from "../queries"
import { RelatedBusinessSection } from "../related-business-section"

const SAMPLE_BUSINESS: BusinessInfo = {
  slug: "spracing",
  name: "SP Racing",
  address: "Av. Warnes 1250, Villa Crespo, CABA",
  placeId: "ChIJTest123",
  lat: -34.5988,
  lng: -58.4452,
  phone: "+54 11 4855-1234",
  whatsappNumber: "+54 9 11 4855-1234",
  whatsappMessage: "Hola SP Racing!",
  hours: [
    { weekday: 1, opensAt: "08:30", closesAt: "12:30" },
    { weekday: 1, opensAt: "14:00", closesAt: "18:30" },
    { weekday: 6, opensAt: "09:00", closesAt: "13:00" },
  ],
}

describe("LocationSection", () => {
  it("renders lazy-loaded place_id iframe, address, and Cómo llegar link", () => {
    render(
      <LocationSection business={SAMPLE_BUSINESS} mapsApiKey="test-maps-key" />
    )

    const iframe = screen.getByTitle("Mapa de SP Racing")
    expect(iframe).toHaveAttribute("loading", "lazy")
    expect(iframe.getAttribute("src")).toContain("q=place_id:ChIJTest123")
    expect(
      screen.getByText("Av. Warnes 1250, Villa Crespo, CABA")
    ).toBeInTheDocument()

    const link = screen.getByRole("link", { name: "Cómo llegar" })
    expect(link).toHaveAttribute(
      "href",
      expect.stringContaining("destination_place_id=ChIJTest123")
    )
  })

  it("renders nothing when location fields are empty", () => {
    const emptyBusiness: BusinessInfo = {
      ...SAMPLE_BUSINESS,
      address: null,
      placeId: null,
      lat: null,
      lng: null,
    }
    const { container } = render(
      <LocationSection business={emptyBusiness} mapsApiKey="test-maps-key" />
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe("ContactHoursSection", () => {
  it("renders tel link, WhatsApp CTA, AR-time open badge, and highlights today", () => {
    // Monday 2026-12-14 10:00 AR (UTC-3 = 13:00 UTC)
    const mondayMorning = new Date("2026-12-14T13:00:00Z")

    render(
      <ContactHoursSection business={SAMPLE_BUSINESS} now={mondayMorning} />
    )

    expect(screen.getByText("Abierto ahora")).toBeInTheDocument()

    const phoneLink = screen.getByRole("link", { name: "+54 11 4855-1234" })
    expect(phoneLink).toHaveAttribute("href", "tel:+541148551234")

    const waLink = screen.getByRole("link", { name: "Escribinos por WhatsApp" })
    expect(waLink).toHaveAttribute(
      "href",
      "https://wa.me/5491148551234?text=Hola%20SP%20Racing!"
    )

    const mondayRow = screen.getByText("Lunes").closest("tr")
    expect(mondayRow).toHaveAttribute("data-state", "selected")
    expect(screen.getByText("08:30–12:30 · 14:00–18:30")).toBeInTheDocument()
    expect(screen.getByText("Hoy")).toBeInTheDocument()
    expect(screen.getAllByText("Cerrado").length).toBeGreaterThan(0)
  })

  it("hides empty contact fields and renders nothing if all contact fields and hours are empty", () => {
    const emptyContact: BusinessInfo = {
      ...SAMPLE_BUSINESS,
      phone: null,
      whatsappNumber: null,
      whatsappMessage: null,
      hours: [],
    }
    const { container } = render(
      <ContactHoursSection business={emptyContact} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe("RelatedBusinessSection", () => {
  it("renders sibling business link and hides when URL is missing", () => {
    const { rerender, container } = render(
      <RelatedBusinessSection
        currentSlug="spracing"
        relatedUrl="https://elnuevopalacio.com.ar"
      />
    )
    expect(
      screen.getByRole("heading", { name: "El Nuevo Palacio" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Visitar El Nuevo Palacio" })
    ).toHaveAttribute("href", "https://elnuevopalacio.com.ar")

    rerender(<RelatedBusinessSection currentSlug="spracing" relatedUrl="" />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe("BusinessInfoEditor", () => {
  beforeEach(() => {
    saveBusinessInfoActionMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
    toastInfoMock.mockReset()
    delete (window as unknown as { google?: unknown }).google
  })

  it("copies Monday hours to Tuesday–Friday, renders live map preview, and saves via action with toast", async () => {
    const user = userEvent.setup()
    saveBusinessInfoActionMock.mockResolvedValue({ ok: true })

    render(
      <BusinessInfoEditor
        business={SAMPLE_BUSINESS}
        mapsApiKey="test-maps-key"
      />
    )

    expect(
      screen.getByTitle("Vista previa del mapa de SP Racing")
    ).toHaveAttribute("src", expect.stringContaining("q=place_id:ChIJTest123"))

    await user.click(
      screen.getByRole("button", {
        name: "Copiar lunes a todos los días hábiles",
      })
    )
    expect(toastInfoMock).toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }))

    await waitFor(() => {
      expect(saveBusinessInfoActionMock).toHaveBeenCalledTimes(1)
      expect(toastSuccessMock).toHaveBeenCalledWith("Datos actualizados")
    })

    const [savedSlug, savedInput] = saveBusinessInfoActionMock.mock
      .calls[0] as [
      string,
      { address: string; placeId: string; hours: unknown[] },
    ]
    expect(savedSlug).toBe("spracing")
    expect(savedInput.address).toBe("Av. Warnes 1250, Villa Crespo, CABA")
    expect(savedInput.placeId).toBe("ChIJTest123")
    expect(savedInput.hours).toContainEqual({
      weekday: 1,
      opensAt: "08:30",
      closesAt: "12:30",
    })
    expect(savedInput.hours).toContainEqual({
      weekday: 2,
      opensAt: "08:30",
      closesAt: "12:30",
    })
    expect(savedInput.hours).toContainEqual({
      weekday: 5,
      opensAt: "14:00",
      closesAt: "18:30",
    })
  })

  it("uses Google Places Autocomplete restricted to ar with session tokens when SDK is available", async () => {
    const user = userEvent.setup()
    const fetchFieldsMock = vi.fn().mockResolvedValue({
      place: {
        id: "ChIJNewPlace",
        formattedAddress: "Av. Corrientes 4500, CABA, Argentina",
        location: {
          lat: () => -34.6037,
          lng: () => -58.4312,
        },
      },
    })
    const fetchAutocompleteSuggestionsMock = vi.fn().mockResolvedValue({
      suggestions: [
        {
          placePrediction: {
            placeId: "ChIJNewPlace",
            text: { text: "Av. Corrientes 4500, CABA" },
            toPlace: () => ({ fetchFields: fetchFieldsMock }),
          },
        },
      ],
    })
    class MockSessionToken {}

    ;(window as unknown as { google: unknown }).google = {
      maps: {
        importLibrary: vi.fn().mockResolvedValue({
          AutocompleteSessionToken: MockSessionToken,
          AutocompleteSuggestion: {
            fetchAutocompleteSuggestions: fetchAutocompleteSuggestionsMock,
          },
        }),
      },
    }

    saveBusinessInfoActionMock.mockResolvedValue({ ok: true })

    render(
      <BusinessInfoEditor
        business={{
          ...SAMPLE_BUSINESS,
          address: "",
          placeId: null,
          lat: null,
          lng: null,
        }}
        mapsApiKey="test-maps-key"
      />
    )

    const addressInput = screen.getByLabelText("Dirección")
    await user.type(addressInput, "Corrientes 4500")

    await waitFor(() => {
      expect(fetchAutocompleteSuggestionsMock).toHaveBeenCalledTimes(1)
    })

    const [autocompleteRequest] = fetchAutocompleteSuggestionsMock.mock
      .calls[0] as [
      {
        input: string
        includedRegionCodes: string[]
        sessionToken: unknown
      },
    ]
    expect(autocompleteRequest.input).toBe("Corrientes 4500")
    expect(autocompleteRequest.includedRegionCodes).toEqual(["ar"])
    expect(autocompleteRequest.sessionToken).toBeInstanceOf(MockSessionToken)

    const option = await screen.findByRole("option", {
      name: "Av. Corrientes 4500, CABA",
    })
    await user.click(option)

    await waitFor(() => {
      expect(addressInput).toHaveValue("Av. Corrientes 4500, CABA, Argentina")
      expect(
        screen.getByTitle("Vista previa del mapa de SP Racing")
      ).toHaveAttribute(
        "src",
        expect.stringContaining("q=place_id:ChIJNewPlace")
      )
    })
  })
})

describe("AccountSettingsForm", () => {
  beforeEach(() => {
    updateDisplayNameActionMock.mockReset()
    signOutActionMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("shows read-only email, updates display name, and triggers signOutAction", async () => {
    const user = userEvent.setup()
    updateDisplayNameActionMock.mockResolvedValue({
      ok: true,
      displayName: "Juan P.",
    })

    render(
      <AccountSettingsForm
        displayName="Juan Pablo"
        email="juan@spracing.com.ar"
      />
    )

    const emailInput = screen.getByLabelText("Email")
    expect(emailInput).toHaveValue("juan@spracing.com.ar")
    expect(emailInput).toBeDisabled()

    const nameInput = screen.getByLabelText("Nombre para mostrar")
    await user.clear(nameInput)
    await user.type(nameInput, "Juan P.")
    await user.click(screen.getByRole("button", { name: "Guardar" }))

    await waitFor(() => {
      expect(updateDisplayNameActionMock).toHaveBeenCalledWith("Juan P.")
      expect(toastSuccessMock).toHaveBeenCalledWith("Nombre actualizado")
    })

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }))
    await waitFor(() => {
      expect(signOutActionMock).toHaveBeenCalledTimes(1)
    })
  })
})
