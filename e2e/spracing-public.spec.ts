import { expect, test } from "@playwright/test"
import { SPRACING_BASE_URL } from "./helpers/auth"

test.describe("SP Racing public plate lookup", () => {
  test("searches a seeded plate from hero and renders sanitized public history with noindex", async ({
    page,
  }) => {
    await page.goto(SPRACING_BASE_URL)

    await page
      .getByLabel("Consultá el historial de tu vehículo")
      .fill("AB123CD")
    await page.getByRole("button", { name: "Consultar" }).click()

    await expect(page).toHaveURL(`${SPRACING_BASE_URL}/historial/AB123CD`)
    await expect(
      page.getByRole("heading", { name: "Volkswagen Gol Trend 1.6 MSI · 2018" })
    ).toBeVisible()
    await expect(
      page.getByText("Cambio de aceite sintético 5W30 y filtros")
    ).toBeVisible()
    await expect(
      page.getByText("Cambio de kit completo de distribución y bomba de agua")
    ).toBeVisible()

    const robotsMeta = await page
      .locator('meta[name="robots"]')
      .getAttribute("content")
    expect(robotsMeta).toContain("noindex")
    expect(robotsMeta).toContain("nofollow")

    const domHtml = await page.content()
    expect(domHtml).not.toContain("Nota interna privada")
    expect(domHtml).not.toContain("retén de cigüeñal")
    expect(domHtml).not.toContain(
      "Cliente pidió revisar ruido en tren delantero"
    )
    expect(domHtml).not.toContain("Juan Pablo")
    expect(domHtml).not.toContain("9BWAB45U8JP000001")
    expect(domHtml).not.toContain("CFZ 1.6 8V")
  })

  test("redirects non-canonical plate path to canonical uppercase URL", async ({
    page,
  }) => {
    await page.goto(`${SPRACING_BASE_URL}/historial/ab-123-cd`)

    await expect(page).toHaveURL(`${SPRACING_BASE_URL}/historial/AB123CD`)
    await expect(
      page.getByRole("heading", { name: "Volkswagen Gol Trend 1.6 MSI · 2018" })
    ).toBeVisible()
  })

  test("shows not-found state for unknown and soft-deleted plates", async ({
    page,
  }) => {
    await page.goto(`${SPRACING_BASE_URL}/historial/AA999ZZ`)
    await expect(page.getByText("No encontramos registros")).toBeVisible()

    await page.goto(`${SPRACING_BASE_URL}/historial/ZZ999ZZ`)
    await expect(page.getByText("No encontramos registros")).toBeVisible()
  })

  test("shows inline validation error for invalid plate input on hero form", async ({
    page,
  }) => {
    await page.goto(SPRACING_BASE_URL)

    await page
      .getByLabel("Consultá el historial de tu vehículo")
      .fill("A123BCD")
    await page.getByRole("button", { name: "Consultar" }).click()

    await expect(page).toHaveURL(`${SPRACING_BASE_URL}/`)
    await expect(
      page.getByText("Ingresá una patente válida, p. ej. AB123CD o ABC123")
    ).toBeVisible()
  })
})
