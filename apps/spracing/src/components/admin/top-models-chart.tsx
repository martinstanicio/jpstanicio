"use client"

import type { DashboardPeriod, DashboardTopModel } from "@workspace/supabase"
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
import { Car } from "lucide-react"
import { PeriodSelect } from "./period-select"

export type TopModelsChartProps = {
  models: DashboardTopModel[]
  period: DashboardPeriod
}

/**
 * Ranked list of the most frequently serviced makes and models for the selected period.
 */
export function TopModelsChart({ models, period }: TopModelsChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Marcas y modelos más atendidos</CardTitle>
        <CardAction>
          <PeriodSelect
            period={period}
            ariaLabel="Período de marcas y modelos más atendidos"
          />
        </CardAction>
      </CardHeader>

      <CardContent>
        {models.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Car aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Todavía no hay visitas registradas</EmptyTitle>
              <EmptyDescription>
                No hay vehículos atendidos para el período seleccionado.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-border divide-y">
            {models.map((item) => (
              <li
                key={`${item.make}-${item.model}`}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <span className="text-foreground truncate text-sm font-medium">
                  {item.label}
                </span>
                <span className="text-foreground font-mono text-sm font-semibold tabular-nums">
                  {item.count.toLocaleString("es-AR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
