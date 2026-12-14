"use server"

import { createServerClient } from "@workspace/supabase/server"
import { redirect } from "next/navigation"
import { sanitizeNextPath } from "./sanitize-next"

export type RequestOtpResult = { ok: true } | { ok: false; error: string }
export type VerifyOtpResult = { ok: false; error: string }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_PATTERN = /^\d{6}$/
const INVALID_OTP_MESSAGE = "Código incorrecto o vencido"

/**
 * Requests a 6-digit passwordless email OTP without creating new users
 * or revealing whether an email address is registered.
 */
export async function requestOtpAction(
  email: string
): Promise<RequestOtpResult> {
  const normalizedEmail = email.trim().toLowerCase()
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return { ok: false, error: "Ingresá un email válido." }
  }

  const supabase = await createServerClient()
  await supabase.auth.signInWithOtp({
    email: normalizedEmail,
    options: {
      shouldCreateUser: false,
    },
  })

  return { ok: true }
}

/**
 * Verifies a 6-digit email OTP code and redirects to the sanitized destination.
 */
export async function verifyOtpAction(
  email: string,
  token: string,
  next?: string
): Promise<VerifyOtpResult> {
  const normalizedEmail = email.trim().toLowerCase()
  const normalizedToken = token.trim()

  if (
    !EMAIL_PATTERN.test(normalizedEmail) ||
    !OTP_PATTERN.test(normalizedToken)
  ) {
    return { ok: false, error: INVALID_OTP_MESSAGE }
  }

  const supabase = await createServerClient()
  const { error } = await supabase.auth.verifyOtp({
    email: normalizedEmail,
    token: normalizedToken,
    type: "email",
  })

  if (error) {
    return { ok: false, error: INVALID_OTP_MESSAGE }
  }

  redirect(sanitizeNextPath(next))
}

/**
 * Signs out the current staff user and redirects to `/admin/login`.
 */
export async function signOutAction(): Promise<never> {
  const supabase = await createServerClient()
  await supabase.auth.signOut()
  redirect("/admin/login")
}
