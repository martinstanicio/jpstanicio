import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { LicensePlateBadge } from "@workspace/ui/components/license-plate-badge"

describe("LicensePlateBadge", () => {
  it("renders Mercosur plate with formatted spacing, blue band, and accessible label", () => {
    render(<LicensePlateBadge plate="AB123CD" />)

    const badge = screen.getByRole("img", {
      name: "Patente Mercosur AB 123 CD",
    })
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveTextContent("AB 123 CD")
    expect(badge).toHaveAttribute("data-plate-format", "mercosur")
    expect(
      badge.querySelector('[data-slot="license-plate-band"]')
    ).toBeInTheDocument()
  })

  it("normalizes unformatted Mercosur input", () => {
    render(<LicensePlateBadge plate="ab-123-cd" size="lg" />)

    const badge = screen.getByRole("img", {
      name: "Patente Mercosur AB 123 CD",
    })
    expect(badge).toHaveTextContent("AB 123 CD")
    expect(badge).toHaveAttribute("data-plate-format", "mercosur")
  })

  it("renders classic Argentine plate without Mercosur band and with accessible label", () => {
    render(<LicensePlateBadge plate="ABC123" size="sm" />)

    const badge = screen.getByRole("img", {
      name: "Patente clásica ABC 123",
    })
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveTextContent("ABC 123")
    expect(badge).toHaveAttribute("data-plate-format", "old")
    expect(
      badge.querySelector('[data-slot="license-plate-band"]')
    ).not.toBeInTheDocument()
  })
})
