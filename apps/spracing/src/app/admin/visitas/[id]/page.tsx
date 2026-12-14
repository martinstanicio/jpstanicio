import { requireAuth } from "@workspace/auth/guard"
import {
  formatDateAR,
  formatKmAR,
  formatPlateDisplay,
  isServiceOverdue,
} from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { LicensePlateBadge } from "@workspace/ui/components/license-plate-badge"
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Clock,
  ExternalLink,
  Lock,
  Pencil,
  SearchX,
  User,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { DeleteVisitDialog } from "@/components/admin/delete-visit-dialog"
import { formatVehicleTitle } from "@/lib/vehicles"
import { loadVisitDetailById } from "@/lib/visits-queries"

type VisitDetailPageProps = {
  params: Promise<{ id: string }>
}

function formatAuditTrail(
  createdByName: string | null,
  updatedByName: string | null
): string | null {
  if (createdByName && updatedByName) {
    return `Creado por ${createdByName} · Editado por ${updatedByName}`
  }
  if (createdByName) {
    return `Creado por ${createdByName}`
  }
  if (updatedByName) {
    return `Editado por ${updatedByName}`
  }
  return null
}

export async function generateMetadata({
  params,
}: VisitDetailPageProps): Promise<Metadata> {
  const { id } = await params
  const visit = await loadVisitDetailById(id)
  const title = visit
    ? `Visita ${formatPlateDisplay(visit.plate)} · ${formatDateAR(visit.visitDate)}`
    : "Visita no encontrada"

  return {
    title,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function VisitDetailPage({
  params,
}: VisitDetailPageProps) {
  const { id } = await params
  await requireAuth(`/admin/visitas/${encodeURIComponent(id)}`)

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
                La visita que buscás no existe o fue eliminada del taller.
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

  const encodedPlate = encodeURIComponent(visit.plate)
  const vehicleTitle = formatVehicleTitle({
    make: visit.makeName,
    model: visit.model,
    version: visit.version,
    year: visit.year,
  })
  const auditTrail = formatAuditTrail(visit.createdByName, visit.updatedByName)

  const nextServiceOverdue = visit.nextServiceDate
    ? isServiceOverdue(visit.nextServiceDate)
    : false
  const nextServiceParts = [
    visit.nextServiceDate ? formatDateAR(visit.nextServiceDate) : null,
    visit.nextServiceKm !== null ? formatKmAR(visit.nextServiceKm) : null,
  ].filter((part): part is string => Boolean(part))

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/admin/vehiculos/${encodedPlate}`}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          <span>Volver a {formatPlateDisplay(visit.plate)}</span>
        </Link>
      </div>

      <Card>
        <CardContent>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <LicensePlateBadge plate={visit.plate} size="lg" />
                <div className="flex flex-col gap-1.5">
                  <h1 className="text-foreground text-2xl font-bold tracking-tight">
                    {vehicleTitle}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-foreground font-mono text-sm font-bold">
                      {formatDateAR(visit.visitDate)}
                    </span>
                    <Badge variant="secondary" size="lg">
                      <span className="font-mono">
                        {formatKmAR(visit.odometerKm)}
                      </span>
                    </Badge>
                  </div>
                </div>
              </div>

              {visit.mechanics.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {visit.mechanics.map((mechanic) => (
                    <Badge
                      key={mechanic.id}
                      variant="outline"
                      radius="full"
                      size="lg"
                    >
                      <User aria-hidden="true" />
                      <span>{mechanic.displayName}</span>
                    </Badge>
                  ))}
                </div>
              ) : null}

              {auditTrail ? (
                <p className="text-muted-foreground text-xs">{auditTrail}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/visitas/${encodeURIComponent(visit.id)}/editar`}
                className={buttonVariants({ variant: "default" })}
              >
                <Pencil data-icon="inline-start" aria-hidden="true" />
                <span>Editar visita</span>
              </Link>

              <Link
                href={`/historial/${encodedPlate}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                <ExternalLink data-icon="inline-start" aria-hidden="true" />
                <span>Ver página pública</span>
              </Link>

              <DeleteVisitDialog
                visitId={visit.id}
                plate={visit.plate}
                visitDate={visit.visitDate}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>Trabajos realizados</CardTitle>
          <CardDescription>
            {visit.items.length === 1
              ? "1 trabajo registrado en esta visita"
              : `${visit.items.length} trabajos registrados en esta visita`}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {visit.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Sin ítems de trabajo registrados.
            </p>
          ) : (
            <ul className="divide-border flex flex-col divide-y">
              {visit.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" radius="full" size="lg">
                      {item.categoryName}
                    </Badge>
                  </div>
                  {item.description?.trim() ? (
                    <p className="text-foreground text-sm leading-relaxed">
                      {item.description.trim()}
                    </p>
                  ) : null}
                  {item.parts?.trim() ? (
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      <span className="text-foreground font-medium">
                        Repuestos:
                      </span>{" "}
                      {item.parts.trim()}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Próximo service</CardTitle>
          <CardDescription>
            Recomendación cargada en esta visita
          </CardDescription>
          {nextServiceParts.length > 0 && visit.nextServiceDate ? (
            <CardAction>
              <Badge
                variant={
                  nextServiceOverdue ? "destructive-light" : "warning-light"
                }
                radius="full"
                size="lg"
              >
                {nextServiceOverdue ? (
                  <AlertTriangle aria-hidden="true" />
                ) : (
                  <Clock aria-hidden="true" />
                )}
                <span>{nextServiceOverdue ? "Vencido" : "Próximo"}</span>
              </Badge>
            </CardAction>
          ) : null}
        </CardHeader>

        <CardContent>
          {nextServiceParts.length > 0 ? (
            <div className="flex items-center gap-3">
              <div className="bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-lg">
                <CalendarClock className="size-5" aria-hidden="true" />
              </div>
              <p className="text-foreground font-mono text-lg font-bold">
                {nextServiceParts.join(" · ")}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              Sin próximo service programado en esta visita.
            </p>
          )}
        </CardContent>
      </Card>

      {visit.internalNote?.trim() ? (
        <Alert>
          <Lock aria-hidden="true" />
          <AlertTitle>
            Nota interna · Solo visible para el personal · No se muestra al
            público
          </AlertTitle>
          <AlertDescription>
            <p>{visit.internalNote.trim()}</p>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
