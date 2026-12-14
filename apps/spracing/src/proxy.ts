import { createAuthProxy } from "@workspace/auth/guard"
import type { NextRequest } from "next/server"

export async function proxy(request: NextRequest) {
  return createAuthProxy(request)
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
}
