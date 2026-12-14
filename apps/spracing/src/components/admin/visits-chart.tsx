"use client"

import type {
  DashboardSeriesMode,
  DashboardSeriesPoint,
} from "@workspace/supabase"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@workspace/ui/components/chart"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { BarChart3 } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts"
import { DASHBOARD_SERIES_OPTIONS } from "@/lib/dashboard"
import { useUpdateDashboardSearchParam } from "./period-select"

export type VisitsChartProps = {
  series: DashboardSeriesPoint[]
  seriesMode: DashboardSeriesMode
}

const visitsChartConfig = {
  count: {
    label: "Visitas",
    color: "var(--chart-1)",
  },
  muted: {
    label: "Visitas",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

/**
 * Visits bar chart with timeframe selector (`30d` | `weeks` | `months`) synced to `?series=...`.
 */
export function VisitsChart({ series, seriesMode }: VisitsChartProps) {
  const { updateParam } = useUpdateDashboardSearchParam()
  const hasVisits = series.some((point) => point.count > 0)
  const maxCount = series.reduce(
    (max, point) => (point.count > max ? point.count : max),
    0
  )

  function handleSeriesChange(nextValue: unknown) {
    if (
      typeof nextValue !== "string" ||
      nextValue === seriesMode ||
      (nextValue !== "30d" && nextValue !== "weeks" && nextValue !== "months")
    ) {
      return
    }
    updateParam("series", nextValue)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Visitas</CardTitle>
        <CardAction>
          <Tabs value={seriesMode} onValueChange={handleSeriesChange}>
            <TabsList>
              {DASHBOARD_SERIES_OPTIONS.map((option) => (
                <TabsTrigger key={option.value} value={option.value}>
                  {option.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>

      <CardContent>
        {!hasVisits ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BarChart3 aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Todavía no hay visitas registradas</EmptyTitle>
              <EmptyDescription>
                Cuando cargues la primera visita, vas a ver su evolución en este
                gráfico.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ChartContainer
            config={visitsChartConfig}
            className="aspect-auto h-64 w-full"
          >
            <BarChart
              data={series}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideIndicator />}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {series.map((point, index) => (
                  <Cell
                    key={point.date || String(index)}
                    fill={
                      point.count === maxCount && maxCount > 0
                        ? "var(--color-count)"
                        : "var(--color-muted)"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
