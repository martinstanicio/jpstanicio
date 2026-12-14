import { expect, test } from "@playwright/test"
import {
  SEEDED_SPRACING_EMAIL,
  SPRACING_BASE_URL,
  loginWithEmailOtp,
} from "./helpers/auth"

function generateTestPlate(): string {
  const now = Date.now()
  const letter1 = String.fromCharCode(65 + (now % 26))
  const letter2 = String.fromCharCode(65 + (Math.floor(now / 26) % 26))
  const digits = String(now % 1000).padStart(3, "0")
  return `E${letter1}${digits}${letter2}Z`
}

test.describe("SP Racing staff vehicle and visit lifecycle", () => {
  test("creates vehicle and visit with internal note, verifies public page, and soft-deletes visit", async ({
    browser,
    page,
  }) => {
    const plate = generateTestPlate()
    const internalNote = `NOTA_SECRETA_${plate}_NO_PUBLICA`
    const workDescription = `Cambio de pastillas y líquido de frenos ${plate}`
    const workParts = `Pastillas Bosch DOT4 ${plate}`

    await loginWithEmailOtp(page, {
      loginUrl: `${SPRACING_BASE_URL}/admin/login`,
      email: SEEDED_SPRACING_EMAIL,
      expectedUrlPattern: /\/admin$/,
    })

    // Enter new plate on dashboard QuickPlateAction
    await page.getByLabel("Patente del vehículo").fill(plate)
    await page.getByRole("button", { name: "Registrar visita" }).click()

    await expect(page).toHaveURL(
      `${SPRACING_BASE_URL}/admin/vehiculos/nuevo?patente=${plate}`
    )

    // Create vehicle
    await page.getByLabel("Año").fill("2021")
    await page.getByRole("combobox", { name: "Marca" }).click()
    await page.getByRole("option", { name: "Toyota" }).click()
    await page.getByLabel("Modelo").fill("Corolla")
    await page.getByLabel("Versión (opcional)").fill("2.0 SEG")
    await page.getByRole("button", { name: "Registrar vehículo" }).click()

    await expect(page).toHaveURL(
      `${SPRACING_BASE_URL}/admin/vehiculos/${plate}`
    )
    await expect(
      page.getByRole("heading", { name: "Toyota Corolla 2.0 SEG · 2021" })
    ).toBeVisible()

    // Navigate to create visit for the new vehicle
    await page.getByRole("link", { name: "Registrar visita" }).click()
    await expect(page).toHaveURL(
      `${SPRACING_BASE_URL}/admin/visitas/nueva?patente=${plate}`
    )

    await page.locator('input[name="odometerKm"]').fill("42500")
    await page
      .getByRole("combobox", { name: "Categoría del trabajo 1" })
      .click()
    await page.getByRole("option", { name: "Frenos" }).click()
    await page
      .locator('textarea[name="items.0.description"]')
      .fill(workDescription)
    await page.locator('input[name="items.0.parts"]').fill(workParts)
    await page.locator('textarea[name="internalNote"]').fill(internalNote)

    await expect(
      page.getByRole("button", { name: "Juan Pablo" })
    ).toHaveAttribute("aria-pressed", "true")

    await page.getByRole("button", { name: "Guardar visita" }).click()

    await expect(page).toHaveURL(
      `${SPRACING_BASE_URL}/admin/vehiculos/${plate}`
    )
    await expect(page.getByText(workDescription)).toBeVisible()
    await expect(page.getByText(internalNote)).toBeVisible()

    // Verify public /historial/<PLATE> in an unauthenticated browser context
    const publicContext = await browser.newContext()
    try {
      const publicPage = await publicContext.newPage()
      await publicPage.goto(`${SPRACING_BASE_URL}/historial/${plate}`)

      await expect(
        publicPage.getByRole("heading", {
          name: "Toyota Corolla 2.0 SEG · 2021",
        })
      ).toBeVisible()
      await expect(publicPage.getByText("42.500 km").first()).toBeVisible()
      await expect(publicPage.getByText(workDescription)).toBeVisible()
      await expect(publicPage.getByText(workParts)).toBeVisible()

      const publicHtml = await publicPage.content()
      expect(publicHtml).not.toContain(internalNote)
      expect(publicHtml).not.toContain("Juan Pablo")

      // Soft-delete the visit from staff portal
      await page.getByRole("link", { name: "Ver / editar visita" }).click()
      await expect(page).toHaveURL(/\/admin\/visitas\/[0-9a-f-]+$/)

      await page.getByRole("button", { name: "Eliminar" }).click()
      await page.getByRole("button", { name: "Eliminar visita" }).click()

      await expect(page).toHaveURL(
        `${SPRACING_BASE_URL}/admin/vehiculos/${plate}`
      )
      await expect(
        page.getByText("Todavía no hay visitas registradas")
      ).toBeVisible()

      // Verify public page reflects soft deletion
      await publicPage.reload()
      await expect(
        publicPage.getByText("Todavía no hay visitas registradas")
      ).toBeVisible()
      await expect(publicPage.getByText(workDescription)).toBeHidden()
    } finally {
      await publicContext.close()
    }
  })
})
