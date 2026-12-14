import { formatDateAR, formatKmAR } from "@workspace/core"
import type { DashboardRecentVisit } from "@workspace/supabase"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardAction,
  CardContent,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Wrench } from "lucide-react"
import Link from "next/link"

export type RecentVisitsTableProps = {
  visits: DashboardRecentVisit[]
}

/**
 * Displays the latest 10 workshop visits with links to vehicle and visit details.
 */
export function RecentVisitsTable({ visits }: RecentVisitsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimas visitas</CardTitle>
        <CardAction>
          <Link
            href="/admin/vehiculos"
            className="text-primary focus-visible:ring-ring rounded-sm text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
          >
            Ver todos los vehículos
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent>
        {visits.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Wrench aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Todavía no hay visitas registradas</EmptyTitle>
              <EmptyDescription>
                Ingresá una patente arriba para registrar la primera visita del
                taller.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Patente</TableHead>
                <TableHead>Vehículo</TableHead>
                <TableHead>Trabajos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visits.map((visit) => (
                <TableRow key={visit.id}>
                  <TableCell>
                    <Link
                      href={`/admin/visitas/${visit.id}`}
                      className="text-foreground focus-visible:ring-ring rounded-sm font-mono text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
                    >
                      {formatDateAR(visit.visit_date)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/vehiculos/${encodeURIComponent(visit.plate)}`}
                      className="focus-visible:ring-ring inline-flex rounded-md outline-none focus-visible:ring-2"
                    >
                      <LicensePlateBadge plate={visit.plate} size="sm" />
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/visitas/${visit.id}`}
                      className="focus-visible:ring-ring flex flex-col rounded-sm outline-none focus-visible:ring-2"
                    >
                      <span className="text-foreground text-sm font-medium hover:underline">
                        {visit.make} {visit.model} · {visit.year}
                      </span>
                      <span className="text-muted-foreground font-mono text-xs">
                        {formatKmAR(visit.odometer_km)}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    {visit.categories.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {visit.categories.map((category) => (
                          <Badge
                            key={category}
                            variant="secondary"
                            radius="full"
                          >
                            {category}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs">
                        Sin categorías
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
