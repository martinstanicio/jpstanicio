import { requireAuth } from "@workspace/auth/guard"
import { formatDateAR, formatPlateDisplay } from "@workspace/core"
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
import { ArrowLeft, SearchX } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { VisitForm } from "@/components/admin/visit-form"
import {
  loadMechanics,
  loadVisitDetailById,
  loadWorkCategories,
} from "@/lib/visits-queries"

type EditVisitPageProps = {
  params: Promise<{ id: string }>
}

export async function generateMetadata({
  params,
}: EditVisitPageProps): Promise<Metadata> {
  const { id } = await params
  const visit = await loadVisitDetailById(id)
  const title = visit
    ? `Editar visita ${formatPlateDisplay(visit.plate)} · ${formatDateAR(visit.visitDate)}`
    : "Editar visita"

  return {
    title,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function EditVisitPage({ params }: EditVisitPageProps) {
  const { id } = await params
  const user = await requireAuth(
    `/admin/visitas/${encodeURIComponent(id)}/editar`
  )

  const visit = await loadVisitDetailById(id)

  if (!visit) {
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
              <EmptyTitle>Visita no encontrada</EmptyTitle>
              <EmptyDescription>
                La visita que querés editar no existe o fue eliminada.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link
                href="/admin/vehiculos"
                className={buttonVariants({ variant: "outline" })}
              >
                Volver a vehículos
              </Link>
            </EmptyContent>
          </Empty>
        </Card>
      </div>
    )
  }

  const [categories, mechanics] = await Promise.all([
    loadWorkCategories(visit.items.map((item) => item.categoryId)),
    loadMechanics(),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/admin/visitas/${encodeURIComponent(visit.id)}`}
          className={buttonVariants({ variant: "outline", size: "icon" })}
          aria-label="Volver al detalle de la visita"
        >
          <ArrowLeft aria-hidden="true" />
        </Link>
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Editar visita
        </h1>
      </div>

      <VisitForm
        mode="edit"
        vehicle={{
          id: visit.vehicleId,
          plate: visit.plate,
          makeName: visit.makeName,
          model: visit.model,
          version: visit.version,
          year: visit.year,
          lastOdometerKm: visit.previousOdometerKm,
          lastVisitDate: null,
        }}
        categories={categories}
        mechanics={mechanics}
        currentUserId={user.id}
        initialVisit={{
          id: visit.id,
          vehicleId: visit.vehicleId,
          visitDate: visit.visitDate,
          odometerKm: visit.odometerKm,
          nextServiceKm: visit.nextServiceKm,
          nextServiceDate: visit.nextServiceDate,
          internalNote: visit.internalNote,
          items: visit.items.map((item) => ({
            id: item.id,
            categoryId: item.categoryId,
            description: item.description,
            parts: item.parts,
          })),
          mechanicIds: visit.mechanics.map((mechanic) => mechanic.id),
        }}
      />
    </div>
  )
}
