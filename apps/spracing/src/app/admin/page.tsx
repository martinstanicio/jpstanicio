import { requireAuth } from "@workspace/auth/guard"
import type { Metadata } from "next"
import { DashboardKpis } from "@/components/admin/dashboard-kpis"
import { QuickPlateAction } from "@/components/admin/quick-plate-action"
import { RecentVisitsTable } from "@/components/admin/recent-visits-table"
import { TopCategoriesChart } from "@/components/admin/top-categories-chart"
import { TopModelsChart } from "@/components/admin/top-models-chart"
import { UpcomingServicesCard } from "@/components/admin/upcoming-services-card"
import { VisitsChart } from "@/components/admin/visits-chart"
import { parseDashboardPeriod, parseDashboardSeriesMode } from "@/lib/dashboard"
import { loadDashboardStats } from "@/lib/dashboard-queries"

export const metadata: Metadata = {
  title: "Inicio",
  robots: {
    index: false,
    follow: false,
  },
}

type AdminDashboardPageProps = {
  searchParams: Promise<{
    series?: string | string[]
    period?: string | string[]
  }>
}

export default async function AdminDashboardPage({
  searchParams,
}: AdminDashboardPageProps) {
  await requireAuth("/admin")

  const resolvedParams = await searchParams
  const seriesMode = parseDashboardSeriesMode(resolvedParams.series)
  const period = parseDashboardPeriod(resolvedParams.period)

  const stats = await loadDashboardStats(period, seriesMode)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          Inicio
        </h1>
        <p className="text-muted-foreground text-sm">
          Resumen operativo del taller y próximos vencimientos.
        </p>
      </div>

      <QuickPlateAction />

      <DashboardKpis kpis={stats.kpis} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <VisitsChart series={stats.visits_series} seriesMode={seriesMode} />
        <TopCategoriesChart categories={stats.top_categories} period={period} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TopModelsChart models={stats.top_models} period={period} />
        <UpcomingServicesCard services={stats.upcoming_services} />
      </div>

      <RecentVisitsTable visits={stats.recent_visits} />
    </div>
  )
}
