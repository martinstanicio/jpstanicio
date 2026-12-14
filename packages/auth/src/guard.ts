import type { User } from "@supabase/supabase-js"
import { updateSession } from "@workspace/supabase/proxy"
import { createServerClient } from "@workspace/supabase/server"
import { redirect } from "next/navigation"
import { type NextRequest, NextResponse } from "next/server"
import { sanitizeNextPath } from "./sanitize-next"

const ADMIN_BASE_PATH = "/admin"
const ADMIN_LOGIN_PATH = "/admin/login"

function isAdminRoute(pathname: string): boolean {
  return (
    pathname === ADMIN_BASE_PATH || pathname.startsWith(`${ADMIN_BASE_PATH}/`)
  )
}

function isLoginRoute(pathname: string): boolean {
  return (
    pathname === ADMIN_LOGIN_PATH || pathname.startsWith(`${ADMIN_LOGIN_PATH}/`)
  )
}

function buildLoginRedirectPath(nextPath?: string): string {
  if (!nextPath) {
    return ADMIN_LOGIN_PATH
  }
  const safeNext = sanitizeNextPath(nextPath)
  if (safeNext === ADMIN_BASE_PATH) {
    return ADMIN_LOGIN_PATH
  }
  return `${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(safeNext)}`
}

function redirectWithCookies(
  url: URL,
  sourceResponse: NextResponse
): NextResponse {
  const redirectResponse = NextResponse.redirect(url)
  for (const cookie of sourceResponse.cookies.getAll()) {
    redirectResponse.cookies.set(cookie)
  }
  return redirectResponse
}

/**
 * Server Component and Server Action session guard.
 * Redirects unauthenticated callers to `/admin/login` and returns the verified `User`.
 */
export async function requireAuth(nextPath?: string): Promise<User> {
  const supabase = await createServerClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect(buildLoginRedirectPath(nextPath))
  }

  return user
}

/**
 * Next.js proxy handler that refreshes Supabase session cookies and gates `/admin/*` routes.
 */
export async function createAuthProxy(
  request: NextRequest
): Promise<NextResponse> {
  const { response, user } = await updateSession(request)
  const { pathname, search } = request.nextUrl

  if (isLoginRoute(pathname)) {
    if (user) {
      const target = sanitizeNextPath(request.nextUrl.searchParams.get("next"))
      const redirectUrl = new URL(target, request.url)
      return redirectWithCookies(redirectUrl, response)
    }
    return response
  }

  if (isAdminRoute(pathname) && !user) {
    const loginPath = buildLoginRedirectPath(`${pathname}${search}`)
    const loginUrl = new URL(loginPath, request.url)
    return redirectWithCookies(loginUrl, response)
  }

  return response
}
