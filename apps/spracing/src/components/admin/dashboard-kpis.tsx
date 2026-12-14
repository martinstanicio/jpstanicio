import type { DashboardKpis as DashboardKpisData } from "@workspace/supabase"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@workspace/ui/components/card"

export type DashboardKpisProps = {
  kpis: DashboardKpisData
}

/**
 * Renders the four operational KPI cards for `/admin`.
 */
export function DashboardKpis({ kpis }: DashboardKpisProps) {
  const items = [
    {
      label: "Visitas hoy",
      value: kpis.visits_today.toLocaleString("es-AR"),
    },
    {
      label: "Esta semana",
      value: kpis.visits_this_week.toLocaleString("es-AR"),
    },
    {
      label: "Este mes",
      value: kpis.visits_this_month.toLocaleString("es-AR"),
    },
    {
      label: "Vehículos atendidos",
      value: `${kpis.distinct_vehicles_this_month.toLocaleString("es-AR")} / ${kpis.distinct_vehicles_all_time.toLocaleString("es-AR")}`,
    },
  ]

  return (
    <section
      aria-label="Indicadores operativos"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map((item) => (
        <Card key={item.label} size="sm">
          <CardHeader>
            <CardDescription>{item.label}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-foreground text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
              {item.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </section>
  )
}
