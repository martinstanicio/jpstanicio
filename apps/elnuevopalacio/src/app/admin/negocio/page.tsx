import { requireAuth } from "@workspace/auth/guard"
import { BusinessInfoEditor } from "@workspace/business-info/business-info-editor"
import type { Metadata } from "next"
import { saveElNuevoPalacioBusinessInfoAction } from "@/app/admin/negocio/actions"
import { loadBusinessInfo } from "@/lib/business"

export const metadata: Metadata = {
  title: "Negocio",
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminNegocioPage() {
  await requireAuth("/admin/negocio")
  const business = await loadBusinessInfo()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Negocio
        </h1>
        <p className="text-muted-foreground text-sm">
          Editá la dirección, teléfonos, WhatsApp y horarios de atención de{" "}
          {business.name}.
        </p>
      </div>

      <BusinessInfoEditor
        business={business}
        onSave={saveElNuevoPalacioBusinessInfoAction}
      />
    </div>
  )
}
