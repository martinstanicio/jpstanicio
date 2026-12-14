import { requireAuth } from "@workspace/auth/guard"
import { normalizePlate } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"
import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { VehicleForm } from "@/components/admin/vehicle-form"
import { loadVehicleMakes } from "@/lib/vehicles-queries"

export const metadata: Metadata = {
  title: "Nuevo vehículo",
  robots: {
    index: false,
    follow: false,
  },
}

type NewVehiclePageProps = {
  searchParams: Promise<{
    patente?: string | string[]
  }>
}

export default async function NewVehiclePage({
  searchParams,
}: NewVehiclePageProps) {
  await requireAuth("/admin/vehiculos/nuevo")
  const resolvedParams = await searchParams
  const rawPatente = Array.isArray(resolvedParams.patente)
    ? resolvedParams.patente[0]
    : resolvedParams.patente
  const initialPlate = rawPatente
    ? normalizePlate(rawPatente) || undefined
    : undefined

  const makes = await loadVehicleMakes()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div>
          <Link
            href="/admin/vehiculos"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            <span>Volver a vehículos</span>
          </Link>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            Nuevo vehículo
          </h1>
          <p className="text-muted-foreground text-sm">
            Registrá los datos del vehículo para cargar su historial de
            servicios.
          </p>
        </div>
      </div>

      <VehicleForm mode="create" makes={makes} initialPlate={initialPlate} />
    </div>
  )
}
