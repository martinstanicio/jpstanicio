"use client"

import type { DashboardPeriod, DashboardTopCategory } from "@workspace/supabase"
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
import { Wrench } from "lucide-react"
import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts"
import { PeriodSelect } from "./period-select"

export type TopCategoriesChartProps = {
  categories: DashboardTopCategory[]
  period: DashboardPeriod
}

const topCategoriesChartConfig = {
  count: {
    label: "Trabajos",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

/**
 * Horizontal bar chart of the most frequent work categories for the selected period.
 */
export function TopCategoriesChart({
  categories,
  period,
}: TopCategoriesChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trabajos más frecuentes</CardTitle>
        <CardAction>
          <PeriodSelect
            period={period}
            ariaLabel="Período de trabajos más frecuentes"
          />
        </CardAction>
      </CardHeader>

      <CardContent>
        {categories.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Wrench aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Todavía no hay visitas registradas</EmptyTitle>
              <EmptyDescription>
                No hay trabajos registrados para el período seleccionado.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ChartContainer
            config={topCategoriesChartConfig}
            className="aspect-auto h-64 w-full"
          >
            <BarChart
              data={categories}
              layout="vertical"
              margin={{ top: 4, right: 32, left: 0, bottom: 4 }}
            >
              <XAxis type="number" hide />
              <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                axisLine={false}
                width={136}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={4}
                barSize={10}
                background={{ fill: "var(--muted)", radius: 4 }}
              >
                <LabelList
                  dataKey="count"
                  position="right"
                  className="fill-foreground font-mono text-xs font-medium"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
