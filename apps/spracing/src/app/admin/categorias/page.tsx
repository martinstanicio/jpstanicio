import { requireAuth } from "@workspace/auth/guard"
import type { Metadata } from "next"
import {
  archiveWorkCategoryAction,
  createWorkCategoryAction,
  renameWorkCategoryAction,
  reorderWorkCategoriesAction,
  restoreWorkCategoryAction,
} from "@/app/admin/categorias/actions"
import { CatalogManager } from "@/components/admin/catalog-manager"
import { loadWorkCategoriesCatalog } from "@/lib/catalog-queries"

export const metadata: Metadata = {
  title: "Categorías de trabajo",
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminCategoriasPage() {
  await requireAuth("/admin/categorias")
  const items = await loadWorkCategoriesCatalog()
  const activeCount = items.filter((item) => item.archivedAt === null).length

  const countLabel =
    activeCount === 1
      ? "1 categoría activa disponible para visitas."
      : `${activeCount} categorías activas disponibles para visitas.`

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Categorías
        </h1>
        <p className="text-muted-foreground text-sm">{countLabel}</p>
      </div>

      <CatalogManager
        kind="categories"
        initialItems={items}
        onCreate={createWorkCategoryAction}
        onRename={renameWorkCategoryAction}
        onReorder={reorderWorkCategoriesAction}
        onArchive={archiveWorkCategoryAction}
        onRestore={restoreWorkCategoryAction}
      />
    </div>
  )
}
