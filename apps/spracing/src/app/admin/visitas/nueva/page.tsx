import { requireAuth } from "@workspace/auth/guard"
import {
  formatPlateDisplay,
  isValidPlate,
  normalizePlate,
} from "@workspace/core"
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
import { VisitForm } from "@/components/admin/visit-form"
import {
  loadMechanics,
  loadVisitVehicleContextByPlate,
  loadWorkCategories,
} from "@/lib/visits-queries"

export const metadata: Metadata = {
  title: "Registrar visita",
  robots: {
    index: false,
    follow: false,
  },
}

type NewVisitPageProps = {
  searchParams: Promise<{
    patente?: string | string[]
  }>
}

export default async function NewVisitPage({
  searchParams,
}: NewVisitPageProps) {
  const resolvedParams = await searchParams
  const rawPatente = Array.isArray(resolvedParams.patente)
    ? resolvedParams.patente[0]
    : resolvedParams.patente
  const normalizedPlate = rawPatente ? normalizePlate(rawPatente) : ""
  const authNext = normalizedPlate
    ? `/admin/visitas/nueva?patente=${encodeURIComponent(normalizedPlate)}`
    : "/admin/visitas/nueva"

  const user = await requireAuth(authNext)

  if (!normalizedPlate || !isValidPlate(normalizedPlate)) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/vehiculos"
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="Volver a vehículos"
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            Registrar visita
          </h1>
        </div>

        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Seleccioná un vehículo</EmptyTitle>
              <EmptyDescription>
                Para registrar una visita necesitás indicar una patente válida
                desde el listado de vehículos o el buscador rápido del panel.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/admin/vehiculos"
                  className={buttonVariants({ variant: "default" })}
                >
                  Ir a vehículos
                </Link>
                <Link
                  href="/admin/vehiculos/nuevo"
                  className={buttonVariants({ variant: "outline" })}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  <span>Nuevo vehículo</span>
                </Link>
              </div>
            </EmptyContent>
          </Empty>
        </Card>
      </div>
    )
  }

  const vehicle = await loadVisitVehicleContextByPlate(normalizedPlate)

  if (!vehicle) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/vehiculos"
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="Volver a vehículos"
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            Registrar visita
          </h1>
        </div>

        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchX aria-hidden="true" />
              </EmptyMedia>
              <LicensePlateBadge plate={normalizedPlate} size="md" />
              <EmptyTitle>Vehículo no encontrado</EmptyTitle>
              <EmptyDescription>
                Todavía no hay un vehículo activo registrado con la patente{" "}
                {formatPlateDisplay(normalizedPlate)}. Crealo primero para poder
                cargarle visitas.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/admin/vehiculos/nuevo?patente=${encodeURIComponent(normalizedPlate)}`}
                  className={buttonVariants({ variant: "default" })}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  <span>Registrar vehículo</span>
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

  const [categories, mechanics] = await Promise.all([
    loadWorkCategories(),
    loadMechanics(),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/admin/vehiculos/${encodeURIComponent(vehicle.plate)}`}
          className={buttonVariants({ variant: "outline", size: "icon" })}
          aria-label={`Volver a ${formatPlateDisplay(vehicle.plate)}`}
        >
          <ArrowLeft aria-hidden="true" />
        </Link>
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Registrar visita
        </h1>
      </div>

      <VisitForm
        mode="create"
        vehicle={vehicle}
        categories={categories}
        mechanics={mechanics}
        currentUserId={user.id}
      />
    </div>
  )
}
