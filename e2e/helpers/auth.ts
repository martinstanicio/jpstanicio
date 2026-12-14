import { type Page, expect } from "@playwright/test"
import { getLatestOtpForEmail, getMailpitMessageIdsForEmail } from "./mailpit"

export const SPRACING_BASE_URL = "http://localhost:3000"
export const ELNUEVOPALACIO_BASE_URL = "http://localhost:3001"

export const SEEDED_SPRACING_EMAIL = "taller@spracing.local"
export const SEEDED_ELNUEVOPALACIO_EMAIL = "repuestos@elnuevopalacio.local"

/**
 * Completes the two-step email OTP login flow on either app using Mailpit.
 */
export async function loginWithEmailOtp(
  page: Page,
  options: {
    loginUrl: string
    email: string
    expectedUrlPattern: RegExp
  }
): Promise<void> {
  const existingMessageIds = await getMailpitMessageIdsForEmail(options.email)

  await page.goto(options.loginUrl)
  await page.getByLabel("Email").fill(options.email)
  await page.getByRole("button", { name: "Enviar código" }).click()

  await expect(
    page.getByRole("heading", { name: "Revisá tu email" })
  ).toBeVisible()

  const otp = await getLatestOtpForEmail(options.email, {
    excludeIds: existingMessageIds,
  })

  await page.getByLabel("Código de verificación").fill(otp)
  await expect(page).toHaveURL(options.expectedUrlPattern)
}
