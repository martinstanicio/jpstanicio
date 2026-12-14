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
  CardFooter,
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
  Plus,
  SearchX,
  User,
  Wrench,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { permanentRedirect } from "next/navigation"
import { DeleteVehicleDialog } from "@/components/admin/delete-vehicle-dialog"
import { resolvePlateRoute } from "@/lib/historial-routing"
import { formatVehicleTitle } from "@/lib/vehicles"
import { loadVehicleDetailByPlate } from "@/lib/vehicles-queries"

type VehicleDetailPageProps = {
  params: Promise<{ patente: string }>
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
}: VehicleDetailPageProps): Promise<Metadata> {
  const { patente } = await params
  const resolution = resolvePlateRoute(patente)
  const title =
    resolution.kind === "invalid"
      ? "Vehículo no encontrado"
      : `Vehículo ${formatPlateDisplay(resolution.canonical)}`

  return {
    title,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function VehicleDetailPage({
  params,
}: VehicleDetailPageProps) {
  const { patente } = await params
  await requireAuth(`/admin/vehiculos/${encodeURIComponent(patente)}`)

  const resolution = resolvePlateRoute(patente)
  if (resolution.kind === "redirect") {
    permanentRedirect(`/admin/vehiculos/${resolution.canonical}`)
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
                La patente indicada no corresponde a un formato argentino válido
                (AB123CD o ABC123).
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/admin/vehiculos/nuevo"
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

  const canonicalPlate = resolution.canonical
  const vehicle = await loadVehicleDetailByPlate(canonicalPlate)

  if (!vehicle) {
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
                Todavía no hay un vehículo activo registrado con la patente{" "}
                {formatPlateDisplay(canonicalPlate)}. Crealo para registrar su
                primera visita.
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

  const vehicleTitle = formatVehicleTitle({
    make: vehicle.makeName,
    model: vehicle.model,
    version: vehicle.version,
    year: vehicle.year,
  })
  const vehicleAudit = formatAuditTrail(
    vehicle.createdByName,
    vehicle.updatedByName
  )

  const nextService = vehicle.nextService
  const nextServiceOverdue = nextService?.date
    ? isServiceOverdue(nextService.date)
    : false
  const nextServiceParts = nextService
    ? [
        nextService.date ? formatDateAR(nextService.date) : null,
        nextService.km !== null ? formatKmAR(nextService.km) : null,
      ].filter((part): part is string => Boolean(part))
    : []

  const visitCountLabel =
    vehicle.visits.length === 1
      ? "1 visita"
      : `${vehicle.visits.length} visitas`

  const encodedPlate = encodeURIComponent(vehicle.plate)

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
        <CardContent>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <LicensePlateBadge plate={vehicle.plate} size="lg" />
                <div className="flex flex-col gap-1">
                  <h1 className="text-foreground text-2xl font-bold tracking-tight">
                    {vehicleTitle}
                  </h1>
                  <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {vehicle.vin ? (
                      <span>
                        VIN:{" "}
                        <span className="text-foreground font-mono">
                          {vehicle.vin}
                        </span>
                      </span>
                    ) : null}
                    {vehicle.engine ? (
                      <span>
                        Motor:{" "}
                        <span className="text-foreground">
                          {vehicle.engine}
                        </span>
                      </span>
                    ) : null}
                    {!vehicle.vin && !vehicle.engine ? (
                      <span>Sin VIN ni motor cargados</span>
                    ) : null}
                  </div>
                </div>
              </div>

              {vehicleAudit ? (
                <p className="text-muted-foreground text-xs">{vehicleAudit}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/visitas/nueva?patente=${encodedPlate}`}
                className={buttonVariants({ variant: "default" })}
              >
                <Plus data-icon="inline-start" aria-hidden="true" />
                <span>Registrar visita</span>
              </Link>

              <Link
                href={`/admin/vehiculos/${encodedPlate}/editar`}
                className={buttonVariants({ variant: "outline" })}
              >
                <Pencil data-icon="inline-start" aria-hidden="true" />
                <span>Editar vehículo</span>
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

              <DeleteVehicleDialog
                vehicleId={vehicle.id}
                plate={vehicle.plate}
                vehicleLabel={vehicleTitle}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Próximo service</CardTitle>
          <CardDescription>
            Recomendación registrada en la última visita del vehículo
          </CardDescription>
          {nextService && nextServiceParts.length > 0 ? (
            <CardAction>
              {nextService.date ? (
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
              ) : null}
            </CardAction>
          ) : null}
        </CardHeader>

        <CardContent>
          {nextService && nextServiceParts.length > 0 ? (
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
              Sin próximo service programado todavía.
            </p>
          )}
        </CardContent>
      </Card>

      <section
        aria-labelledby="timeline-visitas-heading"
        className="flex flex-col gap-4"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="timeline-visitas-heading"
            className="text-foreground text-lg font-semibold tracking-tight"
          >
            Historial interno · {visitCountLabel}
          </h2>
          {vehicle.visits.length > 0 ? (
            <span className="text-muted-foreground text-xs">
              Más recientes primero
            </span>
          ) : null}
        </div>

        {vehicle.visits.length === 0 ? (
          <Card>
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Wrench aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Todavía no hay visitas registradas</EmptyTitle>
                <EmptyDescription>
                  Este vehículo todavía no tiene visitas cargadas en el taller.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Link
                  href={`/admin/visitas/nueva?patente=${encodedPlate}`}
                  className={buttonVariants({ variant: "default" })}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  <span>Registrar primera visita</span>
                </Link>
              </EmptyContent>
            </Empty>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {vehicle.visits.map((visit) => {
              const visitAudit = formatAuditTrail(
                visit.createdByName,
                visit.updatedByName
              )

              return (
                <Card key={visit.id}>
                  <CardHeader className="border-b">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          href={`/admin/visitas/${visit.id}`}
                          className="text-foreground focus-visible:ring-ring rounded-sm font-mono text-sm font-bold hover:underline focus-visible:ring-2 focus-visible:outline-none"
                        >
                          {formatDateAR(visit.visitDate)}
                        </Link>
                        <Badge variant="secondary" size="lg">
                          <span className="font-mono">
                            {formatKmAR(visit.odometerKm)}
                          </span>
                        </Badge>
                      </div>

                      {visit.mechanics.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {visit.mechanics.map((mechanicName) => (
                            <Badge
                              key={mechanicName}
                              variant="outline"
                              radius="full"
                              size="lg"
                            >
                              <User aria-hidden="true" />
                              <span>{mechanicName}</span>
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </CardHeader>

                  <CardContent>
                    <div className="flex flex-col gap-4">
                      {visit.items.length > 0 ? (
                        <ul className="divide-border flex flex-col divide-y">
                          {visit.items.map((item) => (
                            <li
                              key={item.id}
                              className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                  variant="secondary"
                                  radius="full"
                                  size="lg"
                                >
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
                      ) : (
                        <p className="text-muted-foreground text-sm">
                          Sin ítems de trabajo registrados.
                        </p>
                      )}

                      {visit.internalNote?.trim() ? (
                        <Alert>
                          <Lock aria-hidden="true" />
                          <AlertTitle>Nota interna (solo taller)</AlertTitle>
                          <AlertDescription>
                            <p>{visit.internalNote.trim()}</p>
                          </AlertDescription>
                        </Alert>
                      ) : null}
                    </div>
                  </CardContent>

                  <CardFooter className="justify-between border-t">
                    <p className="text-muted-foreground text-xs">
                      {visitAudit ?? "Registro del taller"}
                    </p>
                    <Link
                      href={`/admin/visitas/${visit.id}`}
                      className="text-primary focus-visible:ring-ring rounded-sm text-xs font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
                    >
                      Ver / editar visita
                    </Link>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
