import { requireAuth } from "@workspace/auth/guard"
import { AccountSettingsForm } from "@workspace/business-info/account-settings-form"
import type { Metadata } from "next"
import { getStaffDisplayName } from "@/lib/admin-user"

export const metadata: Metadata = {
  title: "Mi cuenta",
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminCuentaPage() {
  const user = await requireAuth("/admin/cuenta")
  const displayName = await getStaffDisplayName(user)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Mi cuenta
        </h1>
        <p className="text-muted-foreground text-sm">
          Administrá tu nombre visible en el panel y tu sesión actual.
        </p>
      </div>

      <AccountSettingsForm displayName={displayName} email={user.email ?? ""} />
    </div>
  )
}
