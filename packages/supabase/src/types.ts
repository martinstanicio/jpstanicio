export type BusinessSlug = "spracing" | "elnuevopalacio"

export type PublicVisitItem = {
  category: string
  description: string | null
  parts: string | null
}

export type PublicVisit = {
  visit_date: string
  odometer_km: number
  items: PublicVisitItem[]
}

export type PublicNextService = {
  km: number | null
  date: string | null
}

export type PublicVehicleHistory = {
  plate: string
  make: string
  model: string
  version: string | null
  year: number
  next_service: PublicNextService | null
  visits: PublicVisit[]
}

export type DashboardPeriod = "month" | "3m" | "year" | "all"
export type DashboardSeriesMode = "30d" | "weeks" | "months"

export type DashboardKpis = {
  visits_today: number
  visits_this_week: number
  visits_this_month: number
  distinct_vehicles_this_month: number
  distinct_vehicles_all_time: number
}

export type DashboardSeriesPoint = {
  date: string
  label: string
  count: number
}

export type DashboardTopCategory = {
  category_id: string
  name: string
  count: number
}

export type DashboardTopModel = {
  make: string
  model: string
  label: string
  count: number
}

export type DashboardUpcomingService = {
  vehicle_id: string
  plate: string
  make: string
  model: string
  year: number
  next_service_date: string
  next_service_km: number | null
  is_overdue: boolean
}

export type DashboardRecentVisit = {
  id: string
  visit_date: string
  odometer_km: number
  vehicle_id: string
  plate: string
  make: string
  model: string
  year: number
  categories: string[]
}

export type DashboardStats = {
  kpis: DashboardKpis
  visits_series: DashboardSeriesPoint[]
  top_categories: DashboardTopCategory[]
  top_models: DashboardTopModel[]
  upcoming_services: DashboardUpcomingService[]
  recent_visits: DashboardRecentVisit[]
}
