import { formatDateAR, formatKmAR, isServiceOverdue } from "@workspace/core"
import type { DashboardUpcomingService } from "@workspace/supabase"
import { Badge } from "@workspace/ui/components/badge"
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
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { LicensePlateBadge } from "@workspace/ui/components/license-plate-badge"
import { AlertTriangle, CalendarClock, Clock } from "lucide-react"
import Link from "next/link"

export type UpcomingServicesCardProps = {
  services: DashboardUpcomingService[]
  /** Optional clock override for deterministic overdue evaluation in tests. */
  now?: Date
}

/**
 * Displays vehicles whose latest visit has a `next_service_date` already overdue
 * or falling within the next 30 days.
 */
export function UpcomingServicesCard({
  services,
  now,
}: UpcomingServicesCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Próximos vencimientos</CardTitle>
        <CardDescription>
          Services vencidos o programados dentro de los próximos 30 días
        </CardDescription>
        {services.length > 0 ? (
          <CardAction>
            <Badge variant="secondary" radius="full">
              {services.length}
            </Badge>
          </CardAction>
        ) : null}
      </CardHeader>

      <CardContent>
        {services.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarClock aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No hay vencimientos próximos</EmptyTitle>
              <EmptyDescription>
                Ningún vehículo registra un service vencido o dentro de los
                próximos 30 días.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-border divide-y">
            {services.map((service) => {
              const overdue =
                isServiceOverdue(service.next_service_date, now) ||
                (!now && service.is_overdue)

              return (
                <li
                  key={service.vehicle_id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Link
                    href={`/admin/vehiculos/${encodeURIComponent(service.plate)}`}
                    className="focus-visible:ring-ring flex min-w-0 items-center gap-3 rounded-md outline-none focus-visible:ring-2"
                  >
                    <LicensePlateBadge plate={service.plate} size="sm" />
                    <div className="flex min-w-0 flex-col">
                      <span className="text-foreground truncate text-sm font-medium hover:underline">
                        {service.make} {service.model}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        Año {service.year}
                      </span>
                    </div>
                  </Link>

                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end">
                      <span className="text-foreground font-mono text-xs font-medium">
                        {formatDateAR(service.next_service_date)}
                      </span>
                      {service.next_service_km !== null ? (
                        <span className="text-muted-foreground font-mono text-xs">
                          {formatKmAR(service.next_service_km)}
                        </span>
                      ) : null}
                    </div>

                    <Badge
                      variant={overdue ? "destructive-light" : "warning-light"}
                      radius="full"
                    >
                      {overdue ? (
                        <AlertTriangle aria-hidden="true" />
                      ) : (
                        <Clock aria-hidden="true" />
                      )}
                      <span>{overdue ? "Vencido" : "Próximo"}</span>
                    </Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
