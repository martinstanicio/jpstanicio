import type { User } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  getUserMock,
  redirectMock,
  signInWithOtpMock,
  signOutMock,
  updateSessionMock,
  verifyOtpMock,
} = vi.hoisted(() => ({
  signInWithOtpMock: vi.fn(),
  verifyOtpMock: vi.fn(),
  signOutMock: vi.fn(),
  getUserMock: vi.fn(),
  updateSessionMock: vi.fn(),
  redirectMock: vi.fn((url: string): never => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

vi.mock("@workspace/supabase/server", () => ({
  createServerClient: vi.fn(() =>
    Promise.resolve({
      auth: {
        signInWithOtp: signInWithOtpMock,
        verifyOtp: verifyOtpMock,
        signOut: signOutMock,
        getUser: getUserMock,
      },
    })
  ),
}))

vi.mock("@workspace/supabase/proxy", () => ({
  updateSession: updateSessionMock,
}))

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}))

import { requestOtpAction, signOutAction, verifyOtpAction } from "../actions"
import { createAuthProxy, requireAuth } from "../guard"
import { sanitizeNextPath } from "../sanitize-next"

describe("sanitizeNextPath", () => {
  it("accepts valid relative admin paths and query strings", () => {
    expect(sanitizeNextPath("/admin/vehiculos")).toBe("/admin/vehiculos")
    expect(sanitizeNextPath("/admin/visitas/nueva?patente=AB123CD")).toBe(
      "/admin/visitas/nueva?patente=AB123CD"
    )
  })

  it("falls back to /admin for unsafe or empty values", () => {
    expect(sanitizeNextPath("//evil.com")).toBe("/admin")
    expect(sanitizeNextPath("/\\evil.com")).toBe("/admin")
    expect(sanitizeNextPath("https://evil.com")).toBe("/admin")
    expect(sanitizeNextPath("javascript:alert(1)")).toBe("/admin")
    expect(sanitizeNextPath("/admin\n/evil")).toBe("/admin")
    expect(sanitizeNextPath(null)).toBe("/admin")
    expect(sanitizeNextPath(undefined)).toBe("/admin")
    expect(sanitizeNextPath("")).toBe("/admin")
  })
})

describe("requestOtpAction", () => {
  beforeEach(() => {
    signInWithOtpMock.mockReset()
  })

  it("calls signInWithOtp with shouldCreateUser: false and returns ok: true even on user-not-found error (no enumeration)", async () => {
    signInWithOtpMock.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Signups not allowed for otp", status: 422 },
    })

    const result = await requestOtpAction("  Unknown@SPRacing.com.ar ")

    expect(signInWithOtpMock).toHaveBeenCalledWith({
      email: "unknown@spracing.com.ar",
      options: { shouldCreateUser: false },
    })
    expect(result).toEqual({ ok: true })
  })

  it("rejects malformed email addresses without calling Supabase", async () => {
    const result = await requestOtpAction("not-an-email")

    expect(signInWithOtpMock).not.toHaveBeenCalled()
    expect(result).toEqual({
      ok: false,
      error: "Ingresá un email válido.",
    })
  })
})

describe("verifyOtpAction", () => {
  beforeEach(() => {
    verifyOtpMock.mockReset()
    redirectMock.mockClear()
  })

  it("returns an inline Spanish error when verification fails", async () => {
    verifyOtpMock.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Token has expired or is invalid" },
    })

    const result = await verifyOtpAction("juan@spracing.com.ar", "123456")

    expect(verifyOtpMock).toHaveBeenCalledWith({
      email: "juan@spracing.com.ar",
      token: "123456",
      type: "email",
    })
    expect(result).toEqual({
      ok: false,
      error: "Código incorrecto o vencido",
    })
  })

  it("redirects to sanitized next path on successful OTP verification", async () => {
    verifyOtpMock.mockResolvedValue({
      data: { user: { id: "user-1" }, session: {} },
      error: null,
    })

    await expect(
      verifyOtpAction(
        "juan@spracing.com.ar",
        "123456",
        "/admin/visitas/nueva?patente=AB123CD"
      )
    ).rejects.toThrow("NEXT_REDIRECT:/admin/visitas/nueva?patente=AB123CD")

    await expect(
      verifyOtpAction("juan@spracing.com.ar", "123456", "https://evil.com")
    ).rejects.toThrow("NEXT_REDIRECT:/admin")
  })
})

describe("signOutAction", () => {
  beforeEach(() => {
    signOutMock.mockReset()
    redirectMock.mockClear()
  })

  it("signs out and redirects to /admin/login", async () => {
    signOutMock.mockResolvedValue({ error: null })

    await expect(signOutAction()).rejects.toThrow("NEXT_REDIRECT:/admin/login")
    expect(signOutMock).toHaveBeenCalledTimes(1)
  })
})

describe("requireAuth", () => {
  beforeEach(() => {
    getUserMock.mockReset()
    redirectMock.mockClear()
  })

  it("returns the authenticated user when present", async () => {
    const fakeUser = { id: "staff-1", email: "juan@spracing.com.ar" } as User
    getUserMock.mockResolvedValue({ data: { user: fakeUser }, error: null })

    const user = await requireAuth("/admin/vehiculos")
    expect(user).toBe(fakeUser)
    expect(redirectMock).not.toHaveBeenCalled()
  })

  it("redirects unauthenticated callers to /admin/login with sanitized next param", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null })

    await expect(requireAuth("/admin/vehiculos")).rejects.toThrow(
      "NEXT_REDIRECT:/admin/login?next=%2Fadmin%2Fvehiculos"
    )

    await expect(requireAuth()).rejects.toThrow("NEXT_REDIRECT:/admin/login")
  })
})

describe("createAuthProxy", () => {
  beforeEach(() => {
    updateSessionMock.mockReset()
  })

  it("allows unauthenticated requests on /admin/login and preserves session response", async () => {
    const sessionResponse = NextResponse.next()
    updateSessionMock.mockResolvedValue({
      response: sessionResponse,
      user: null,
    })

    const request = new NextRequest("http://localhost:3000/admin/login")
    const result = await createAuthProxy(request)

    expect(result).toBe(sessionResponse)
  })

  it("redirects unauthenticated requests on /admin/* to /admin/login?next=... preserving refreshed cookies", async () => {
    const sessionResponse = NextResponse.next()
    sessionResponse.cookies.set("sb-refresh", "cookie-val", { path: "/" })
    updateSessionMock.mockResolvedValue({
      response: sessionResponse,
      user: null,
    })

    const request = new NextRequest(
      "http://localhost:3000/admin/visitas/nueva?patente=AB123CD"
    )
    const result = await createAuthProxy(request)

    expect(result.status).toBe(307)
    expect(result.headers.get("location")).toBe(
      "http://localhost:3000/admin/login?next=%2Fadmin%2Fvisitas%2Fnueva%3Fpatente%3DAB123CD"
    )
    expect(result.cookies.get("sb-refresh")?.value).toBe("cookie-val")
  })

  it("redirects authenticated users away from /admin/login to sanitized next target", async () => {
    const sessionResponse = NextResponse.next()
    updateSessionMock.mockResolvedValue({
      response: sessionResponse,
      user: { id: "staff-1" } as User,
    })

    const request = new NextRequest(
      "http://localhost:3000/admin/login?next=/admin/vehiculos"
    )
    const result = await createAuthProxy(request)

    expect(result.status).toBe(307)
    expect(result.headers.get("location")).toBe(
      "http://localhost:3000/admin/vehiculos"
    )
  })

  it("passes through authenticated requests on /admin/* and public routes", async () => {
    const sessionResponse = NextResponse.next()
    updateSessionMock.mockResolvedValue({
      response: sessionResponse,
      user: { id: "staff-1" } as User,
    })

    const adminResult = await createAuthProxy(
      new NextRequest("http://localhost:3000/admin")
    )
    expect(adminResult).toBe(sessionResponse)

    updateSessionMock.mockResolvedValue({
      response: sessionResponse,
      user: null,
    })
    const publicResult = await createAuthProxy(
      new NextRequest("http://localhost:3000/patente/AB123CD")
    )
    expect(publicResult).toBe(sessionResponse)
  })
})
