import { requireAuth } from "@workspace/auth/guard"
import { buttonVariants } from "@workspace/ui/components/button"
import { Plus } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { VehiclesTable } from "@/components/admin/vehicles-table"
import { loadVehiclesList } from "@/lib/vehicles-queries"

export const metadata: Metadata = {
  title: "Vehículos",
  robots: {
    index: false,
    follow: false,
  },
}

type AdminVehiclesPageProps = {
  searchParams: Promise<{
    q?: string | string[]
    sort?: string | string[]
    dir?: string | string[]
    page?: string | string[]
  }>
}

export default async function AdminVehiclesPage({
  searchParams,
}: AdminVehiclesPageProps) {
  await requireAuth("/admin/vehiculos")
  const resolvedParams = await searchParams
  const result = await loadVehiclesList(resolvedParams)

  const countLabel =
    result.totalCount === 1
      ? "1 vehículo registrado en el taller."
      : `${result.totalCount} vehículos registrados en el taller.`

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            Vehículos
          </h1>
          <p className="text-muted-foreground text-sm">{countLabel}</p>
        </div>

        <Link
          href="/admin/vehiculos/nuevo"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus data-icon="inline-start" aria-hidden="true" />
          <span>Nuevo vehículo</span>
        </Link>
      </div>

      <VehiclesTable result={result} />
    </div>
  )
}
