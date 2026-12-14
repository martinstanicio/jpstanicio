import type {
  DashboardKpis,
  DashboardPeriod,
  DashboardRecentVisit,
  DashboardSeriesMode,
  DashboardSeriesPoint,
  DashboardStats,
  DashboardTopCategory,
  DashboardTopModel,
  DashboardUpcomingService,
} from "@workspace/supabase"

export const DASHBOARD_SERIES_OPTIONS: ReadonlyArray<{
  value: DashboardSeriesMode
  label: string
}> = [
  { value: "30d", label: "30 días" },
  { value: "weeks", label: "Semanas" },
  { value: "months", label: "Meses" },
]

export const DASHBOARD_PERIOD_OPTIONS: ReadonlyArray<{
  value: DashboardPeriod
  label: string
}> = [
  { value: "month", label: "Este mes" },
  { value: "3m", label: "Últimos 3 meses" },
  { value: "year", label: "Último año" },
  { value: "all", label: "Histórico" },
]

export const EMPTY_DASHBOARD_STATS: DashboardStats = {
  kpis: {
    visits_today: 0,
    visits_this_week: 0,
    visits_this_month: 0,
    distinct_vehicles_this_month: 0,
    distinct_vehicles_all_time: 0,
  },
  visits_series: [],
  top_categories: [],
  top_models: [],
  upcoming_services: [],
  recent_visits: [],
}

function takeFirstParam(
  raw: string | string[] | undefined
): string | undefined {
  if (Array.isArray(raw)) {
    return raw[0]
  }
  return raw
}

/**
 * Normalizes a `series` URL search param to a valid `DashboardSeriesMode` (`"30d"` by default).
 */
export function parseDashboardSeriesMode(
  raw: string | string[] | undefined
): DashboardSeriesMode {
  const value = takeFirstParam(raw)
  if (value === "weeks" || value === "months" || value === "30d") {
    return value
  }
  return "30d"
}

/**
 * Normalizes a `period` URL search param to a valid `DashboardPeriod` (`"month"` by default).
 */
export function parseDashboardPeriod(
  raw: string | string[] | undefined
): DashboardPeriod {
  const value = takeFirstParam(raw)
  if (
    value === "month" ||
    value === "3m" ||
    value === "year" ||
    value === "all"
  ) {
    return value
  }
  return "month"
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback
}

function parseKpis(raw: unknown): DashboardKpis {
  if (!isRecord(raw)) {
    return EMPTY_DASHBOARD_STATS.kpis
  }
  return {
    visits_today: asNumber(raw.visits_today),
    visits_this_week: asNumber(raw.visits_this_week),
    visits_this_month: asNumber(raw.visits_this_month),
    distinct_vehicles_this_month: asNumber(raw.distinct_vehicles_this_month),
    distinct_vehicles_all_time: asNumber(raw.distinct_vehicles_all_time),
  }
}

function parseSeries(raw: unknown): DashboardSeriesPoint[] {
  if (!Array.isArray(raw)) {
    return []
  }
  return raw.filter(isRecord).map((point) => ({
    date: asString(point.date),
    label: asString(point.label),
    count: asNumber(point.count),
  }))
}

function parseTopCategories(raw: unknown): DashboardTopCategory[] {
  if (!Array.isArray(raw)) {
    return []
  }
  return raw.filter(isRecord).map((item) => ({
    category_id: asString(item.category_id),
    name: asString(item.name),
    count: asNumber(item.count),
  }))
}

function parseTopModels(raw: unknown): DashboardTopModel[] {
  if (!Array.isArray(raw)) {
    return []
  }
  return raw.filter(isRecord).map((item) => ({
    make: asString(item.make),
    model: asString(item.model),
    label: asString(item.label),
    count: asNumber(item.count),
  }))
}

function parseUpcomingServices(raw: unknown): DashboardUpcomingService[] {
  if (!Array.isArray(raw)) {
    return []
  }
  return raw.filter(isRecord).map((item) => ({
    vehicle_id: asString(item.vehicle_id),
    plate: asString(item.plate),
    make: asString(item.make),
    model: asString(item.model),
    year: asNumber(item.year),
    next_service_date: asString(item.next_service_date),
    next_service_km:
      typeof item.next_service_km === "number" &&
      Number.isFinite(item.next_service_km)
        ? item.next_service_km
        : null,
    is_overdue: Boolean(item.is_overdue),
  }))
}

function parseRecentVisits(raw: unknown): DashboardRecentVisit[] {
  if (!Array.isArray(raw)) {
    return []
  }
  return raw.filter(isRecord).map((item) => ({
    id: asString(item.id),
    visit_date: asString(item.visit_date),
    odometer_km: asNumber(item.odometer_km),
    vehicle_id: asString(item.vehicle_id),
    plate: asString(item.plate),
    make: asString(item.make),
    model: asString(item.model),
    year: asNumber(item.year),
    categories: Array.isArray(item.categories)
      ? item.categories.filter((cat): cat is string => typeof cat === "string")
      : [],
  }))
}

/**
 * Safely parses the JSON payload returned by `public.get_dashboard_stats`.
 */
export function parseDashboardStats(raw: unknown): DashboardStats {
  if (!isRecord(raw)) {
    return EMPTY_DASHBOARD_STATS
  }

  return {
    kpis: parseKpis(raw.kpis),
    visits_series: parseSeries(raw.visits_series),
    top_categories: parseTopCategories(raw.top_categories),
    top_models: parseTopModels(raw.top_models),
    upcoming_services: parseUpcomingServices(raw.upcoming_services),
    recent_visits: parseRecentVisits(raw.recent_visits),
  }
}
