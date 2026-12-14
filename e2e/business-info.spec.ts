import { type Page, expect, test } from "@playwright/test"
import {
  ELNUEVOPALACIO_BASE_URL,
  SEEDED_ELNUEVOPALACIO_EMAIL,
  loginWithEmailOtp,
} from "./helpers/auth"

async function setLunesSplitShifts(
  page: Page,
  morning: { opensAt: string; closesAt: string },
  afternoon: { opensAt: string; closesAt: string }
): Promise<void> {
  const lunesSwitch = page.getByRole("switch", { name: "Lunes abierto" })
  const isChecked = await lunesSwitch.getAttribute("aria-checked")
  if (isChecked !== "true") {
    await lunesSwitch.click()
  }

  await page.getByLabel("Apertura Lunes franja 1").fill(morning.opensAt)
  await page.getByLabel("Cierre Lunes franja 1").fill(morning.closesAt)
  await page.getByLabel("Apertura Lunes franja 2").fill(afternoon.opensAt)
  await page.getByLabel("Cierre Lunes franja 2").fill(afternoon.closesAt)
}

test.describe("Business info admin editor & landing revalidation", () => {
  test("updates phone, WhatsApp, and split-shift hours on El Nuevo Palacio and reflects on landing", async ({
    page,
  }) => {
    const updatedPhone = "+541148559876"
    const updatedWhatsapp = "5491148559876"
    const seededPhone = "+541148555678"
    const seededWhatsapp = "5491148555678"

    await loginWithEmailOtp(page, {
      loginUrl: `${ELNUEVOPALACIO_BASE_URL}/admin/login`,
      email: SEEDED_ELNUEVOPALACIO_EMAIL,
      expectedUrlPattern: /\/admin\/negocio$/,
    })

    try {
      await page.getByLabel("Teléfono", { exact: true }).fill(updatedPhone)
      await page.getByLabel("WhatsApp", { exact: true }).fill(updatedWhatsapp)
      await setLunesSplitShifts(
        page,
        { opensAt: "09:00", closesAt: "13:00" },
        { opensAt: "15:00", closesAt: "19:30" }
      )

      await page.getByRole("button", { name: "Guardar cambios" }).click()
      await expect(page.getByText("Datos actualizados")).toBeVisible()

      await page.goto(`${ELNUEVOPALACIO_BASE_URL}/`)

      await expect(
        page.locator(`a[href="tel:${updatedPhone}"]`).first()
      ).toBeVisible()
      await expect(
        page.locator(`a[href^="https://wa.me/${updatedWhatsapp}"]`).first()
      ).toBeVisible()

      const hoursTable = page.getByRole("table", {
        name: "Horarios semanales de atención",
      })
      await expect(
        hoursTable.getByText("09:00–13:00 · 15:00–19:30")
      ).toBeVisible()
    } finally {
      await page.goto(`${ELNUEVOPALACIO_BASE_URL}/admin/negocio`)
      await page.getByLabel("Teléfono", { exact: true }).fill(seededPhone)
      await page.getByLabel("WhatsApp", { exact: true }).fill(seededWhatsapp)
      await setLunesSplitShifts(
        page,
        { opensAt: "08:30", closesAt: "12:30" },
        { opensAt: "14:00", closesAt: "18:30" }
      )
      await page.getByRole("button", { name: "Guardar cambios" }).click()
      await expect(page.getByText("Datos actualizados")).toBeVisible()
    }
  })
})
