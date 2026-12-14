import { LoginView } from "@workspace/auth/login-view"
import { sanitizeNextPath } from "@workspace/auth/sanitize-next"
import type { Metadata } from "next"
import { BrandMark } from "@/components/brand-logo"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Acceso personal",
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const resolvedSearchParams = await searchParams
  const rawNext = resolvedSearchParams.next
  const nextValue = Array.isArray(rawNext) ? rawNext[0] : rawNext
  const nextPath = nextValue ? sanitizeNextPath(nextValue) : "/admin/negocio"

  return (
    <LoginView
      brandName="El Nuevo Palacio"
      brandSubtitle="Acceso personal · Casa de Repuestos"
      logo={<BrandMark />}
      nextPath={nextPath}
      publicHref="/"
    />
  )
}
