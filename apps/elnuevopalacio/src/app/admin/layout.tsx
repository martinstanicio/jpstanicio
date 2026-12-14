import { signOutAction } from "@workspace/auth/actions"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import { AdminNavShell } from "@/components/admin-nav-shell"
import { BrandLogo } from "@/components/brand-logo"
import { getAuthenticatedUser, getStaffDisplayName } from "@/lib/admin-user"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const user = await getAuthenticatedUser()

  if (!user) {
    return <>{children}</>
  }

  const displayName = await getStaffDisplayName(user)

  return (
    <AdminNavShell
      brand={<BrandLogo subtitle="Panel de administración" />}
      userDisplayName={displayName}
      userSubtitle="Personal"
      siteHref="/"
      onSignOut={signOutAction}
    >
      {children}
    </AdminNavShell>
  )
}
