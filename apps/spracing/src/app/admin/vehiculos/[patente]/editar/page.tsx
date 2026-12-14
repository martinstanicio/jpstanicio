import { requireAuth } from "@workspace/auth/guard"
import { formatPlateDisplay } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { LicensePlateBadge } from "@workspace/ui/components/license-plate-badge"
import { ArrowLeft, Plus, SearchX } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { permanentRedirect } from "next/navigation"
import { VehicleForm } from "@/components/admin/vehicle-form"
import { resolvePlateRoute } from "@/lib/historial-routing"
import { loadVehicleForEditByPlate } from "@/lib/vehicles-queries"

type EditVehiclePageProps = {
  params: Promise<{ patente: string }>
}

export async function generateMetadata({
  params,
}: EditVehiclePageProps): Promise<Metadata> {
  const { patente } = await params
  const resolution = resolvePlateRoute(patente)
  const title =
    resolution.kind === "invalid"
      ? "Editar vehículo"
      : `Editar ${formatPlateDisplay(resolution.canonical)}`

  return {
    title,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function EditVehiclePage({
  params,
}: EditVehiclePageProps) {
  const { patente } = await params
  await requireAuth(`/admin/vehiculos/${encodeURIComponent(patente)}/editar`)

  const resolution = resolvePlateRoute(patente)
  if (resolution.kind === "redirect") {
    permanentRedirect(`/admin/vehiculos/${resolution.canonical}/editar`)
  }

  if (resolution.kind === "invalid") {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <Link
            href="/admin/vehiculos"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            <span>Volver a vehículos</span>
          </Link>
        </div>

        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Patente inválida</EmptyTitle>
              <EmptyDescription>
                La patente indicada no corresponde a un formato válido.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      </div>
    )
  }

  const canonicalPlate = resolution.canonical
  const data = await loadVehicleForEditByPlate(canonicalPlate)

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <Link
            href="/admin/vehiculos"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            <span>Volver a vehículos</span>
          </Link>
        </div>

        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX aria-hidden="true" />
              </EmptyMedia>
              <LicensePlateBadge plate={canonicalPlate} size="md" />
              <EmptyTitle>Vehículo no encontrado</EmptyTitle>
              <EmptyDescription>
                No encontramos un vehículo activo con la patente{" "}
                {formatPlateDisplay(canonicalPlate)}.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/admin/vehiculos/nuevo?patente=${encodeURIComponent(canonicalPlate)}`}
                  className={buttonVariants({ variant: "default" })}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  <span>Registrar visita</span>
                </Link>
                <Link
                  href="/admin/vehiculos"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Volver a vehículos
                </Link>
              </div>
            </EmptyContent>
          </Empty>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div>
          <Link
            href={`/admin/vehiculos/${encodeURIComponent(data.vehicle.plate)}`}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            <span>Volver al vehículo</span>
          </Link>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            Editar vehículo {formatPlateDisplay(data.vehicle.plate)}
          </h1>
          <p className="text-muted-foreground text-sm">
            Actualizá los datos del vehículo registrado en el taller.
          </p>
        </div>
      </div>

      <VehicleForm
        mode="edit"
        makes={data.makes}
        initialVehicle={data.vehicle}
      />
    </div>
  )
}
