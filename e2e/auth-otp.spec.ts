import { expect, test } from "@playwright/test"
import {
  ELNUEVOPALACIO_BASE_URL,
  SEEDED_ELNUEVOPALACIO_EMAIL,
  SEEDED_SPRACING_EMAIL,
  SPRACING_BASE_URL,
  loginWithEmailOtp,
} from "./helpers/auth"

test.describe("Email OTP authentication", () => {
  test("shows identical Step 2 screen for unknown emails without enumeration", async ({
    page,
  }) => {
    const unknownEmail = "desconocido@example.com"
    await page.goto(`${SPRACING_BASE_URL}/admin/login`)

    await page.getByLabel("Email").fill(unknownEmail)
    await page.getByRole("button", { name: "Enviar código" }).click()

    await expect(
      page.getByRole("heading", { name: "Revisá tu email" })
    ).toBeVisible()
    await expect(
      page.getByText(
        `Ingresá el código de 6 dígitos que enviamos a ${unknownEmail}.`
      )
    ).toBeVisible()
    await expect(page.getByLabel("Código de verificación")).toBeVisible()
    await expect(page.getByRole("button", { name: "Ingresar" })).toBeVisible()
  })

  test("logs in seeded staff on SP Racing via Mailpit OTP and blocks open redirects", async ({
    page,
  }) => {
    await loginWithEmailOtp(page, {
      loginUrl: `${SPRACING_BASE_URL}/admin/login?next=${encodeURIComponent("//evil.com")}`,
      email: SEEDED_SPRACING_EMAIL,
      expectedUrlPattern: /\/admin$/,
    })

    expect(new URL(page.url()).pathname).toBe("/admin")
    await expect(page.getByRole("heading", { name: "Inicio" })).toBeVisible()
  })

  test("logs in seeded staff on El Nuevo Palacio via Mailpit OTP", async ({
    page,
  }) => {
    await loginWithEmailOtp(page, {
      loginUrl: `${ELNUEVOPALACIO_BASE_URL}/admin/login`,
      email: SEEDED_ELNUEVOPALACIO_EMAIL,
      expectedUrlPattern: /\/admin\/negocio$/,
    })

    await expect(page.getByRole("heading", { name: "Negocio" })).toBeVisible()
    await expect(
      page.getByText("Datos de contacto — El Nuevo Palacio")
    ).toBeVisible()
  })
})
