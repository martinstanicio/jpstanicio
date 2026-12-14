import { requireAuth } from "@workspace/auth/guard"
import type { Metadata } from "next"
import {
  archiveVehicleMakeAction,
  createVehicleMakeAction,
  renameVehicleMakeAction,
  reorderVehicleMakesAction,
  restoreVehicleMakeAction,
} from "@/app/admin/marcas/actions"
import { CatalogManager } from "@/components/admin/catalog-manager"
import { loadVehicleMakesCatalog } from "@/lib/catalog-queries"

export const metadata: Metadata = {
  title: "Marcas de vehículos",
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminMarcasPage() {
  await requireAuth("/admin/marcas")
  const items = await loadVehicleMakesCatalog()
  const activeCount = items.filter((item) => item.archivedAt === null).length

  const countLabel =
    activeCount === 1
      ? "1 marca activa disponible para vehículos."
      : `${activeCount} marcas activas disponibles para vehículos.`

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Marcas
        </h1>
        <p className="text-muted-foreground text-sm">{countLabel}</p>
      </div>

      <CatalogManager
        kind="makes"
        initialItems={items}
        onCreate={createVehicleMakeAction}
        onRename={renameVehicleMakeAction}
        onReorder={reorderVehicleMakesAction}
        onArchive={archiveVehicleMakeAction}
        onRestore={restoreVehicleMakeAction}
      />
    </div>
  )
}
