import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { PLATE_VALIDATION_ERROR } from "@workspace/core"
import type { DashboardStats } from "@workspace/supabase"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  redirectMock,
  replaceMock,
  resolvePlateActionMock,
  getUserMock,
  maybeSingleMock,
} = vi.hoisted(() => ({
  redirectMock: vi.fn((url: string) => {
    const error = new Error(`NEXT_REDIRECT:${url}`)
    throw error
  }),
  replaceMock: vi.fn(),
  resolvePlateActionMock: vi.fn(),
  getUserMock: vi.fn(),
  maybeSingleMock: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => "/admin",
  useSearchParams: () => new URLSearchParams("series=30d&period=month"),
}))

vi.mock("@workspace/supabase/server", () => ({
  createServerClient: vi.fn(() =>
    Promise.resolve({
      auth: {
        getUser: getUserMock,
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            is: () => ({
              maybeSingle: maybeSingleMock,
            }),
          }),
        }),
      }),
    })
  ),
}))

import { resolvePlateAction } from "@/app/admin/actions"
import { DashboardKpis } from "@/components/admin/dashboard-kpis"
import { QuickPlateAction } from "@/components/admin/quick-plate-action"
import { RecentVisitsTable } from "@/components/admin/recent-visits-table"
import { TopCategoriesChart } from "@/components/admin/top-categories-chart"
import { TopModelsChart } from "@/components/admin/top-models-chart"
import { UpcomingServicesCard } from "@/components/admin/upcoming-services-card"
import { VisitsChart } from "@/components/admin/visits-chart"
import {
  EMPTY_DASHBOARD_STATS,
  parseDashboardPeriod,
  parseDashboardSeriesMode,
  parseDashboardStats,
} from "@/lib/dashboard"

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

const SAMPLE_STATS: DashboardStats = {
  kpis: {
    visits_today: 6,
    visits_this_week: 24,
    visits_this_month: 89,
    distinct_vehicles_this_month: 74,
    distinct_vehicles_all_time: 412,
  },
  visits_series: [
    { date: "2026-11-11", label: "11/11", count: 3 },
    { date: "2026-11-12", label: "12/11", count: 6 },
  ],
  top_categories: [
    { category_id: "cat-1", name: "Service general", count: 38 },
    { category_id: "cat-2", name: "Frenos", count: 24 },
  ],
  top_models: [
    {
      make: "Volkswagen",
      model: "Gol Trend",
      label: "Volkswagen Gol Trend",
      count: 19,
    },
    { make: "Toyota", model: "Hilux", label: "Toyota Hilux", count: 14 },
  ],
  upcoming_services: [
    {
      vehicle_id: "veh-1",
      plate: "AB123CD",
      make: "Volkswagen",
      model: "Gol Trend",
      year: 2017,
      next_service_date: "2026-11-01",
      next_service_km: 95000,
      is_overdue: true,
    },
    {
      vehicle_id: "veh-2",
      plate: "ABC123",
      make: "Toyota",
      model: "Corolla",
      year: 2014,
      next_service_date: "2026-12-05",
      next_service_km: null,
      is_overdue: false,
    },
  ],
  recent_visits: [
    {
      id: "vis-1",
      visit_date: "2026-11-12",
      odometer_km: 85230,
      vehicle_id: "veh-1",
      plate: "AB123CD",
      make: "Volkswagen",
      model: "Gol Trend",
      year: 2017,
      categories: ["Service general", "Frenos"],
    },
  ],
}

describe("dashboard helpers", () => {
  it("normalizes series and period URL search params safely", () => {
    expect(parseDashboardSeriesMode(undefined)).toBe("30d")
    expect(parseDashboardSeriesMode("weeks")).toBe("weeks")
    expect(parseDashboardSeriesMode(["months", "30d"])).toBe("months")
    expect(parseDashboardSeriesMode("invalid")).toBe("30d")

    expect(parseDashboardPeriod(undefined)).toBe("month")
    expect(parseDashboardPeriod("3m")).toBe("3m")
    expect(parseDashboardPeriod("year")).toBe("year")
    expect(parseDashboardPeriod(["all"])).toBe("all")
    expect(parseDashboardPeriod("bogus")).toBe("month")
  })

  it("parses invalid or null RPC payloads into empty stats", () => {
    expect(parseDashboardStats(null)).toEqual(EMPTY_DASHBOARD_STATS)
    expect(parseDashboardStats("unexpected")).toEqual(EMPTY_DASHBOARD_STATS)
  })
})

describe("resolvePlateAction", () => {
  beforeEach(() => {
    redirectMock.mockClear()
    getUserMock.mockReset()
    maybeSingleMock.mockReset()
    resolvePlateActionMock.mockReset()
  })

  it("returns validation error for invalid plate without querying Supabase", async () => {
    const result = await resolvePlateAction("12345")
    expect(result).toEqual({ ok: false, error: PLATE_VALIDATION_ERROR })
    expect(getUserMock).not.toHaveBeenCalled()
    expect(redirectMock).not.toHaveBeenCalled()
  })

  it("returns auth error when session is missing", async () => {
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: new Error("No session"),
    })

    const result = await resolvePlateAction("ab-123-cd")
    expect(result).toEqual({
      ok: false,
      error: "Tu sesión expiró. Volvé a ingresar.",
    })
  })

  it("redirects to /admin/visitas/nueva when active vehicle exists", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    maybeSingleMock.mockResolvedValue({
      data: { id: "veh-1" },
      error: null,
    })

    await expect(resolvePlateAction(" ab-123-cd ")).rejects.toThrow(
      "NEXT_REDIRECT:/admin/visitas/nueva?patente=AB123CD"
    )
    expect(redirectMock).toHaveBeenCalledWith(
      "/admin/visitas/nueva?patente=AB123CD"
    )
  })

  it("redirects to /admin/vehiculos/nuevo when no active vehicle matches", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    })
    maybeSingleMock.mockResolvedValue({
      data: null,
      error: null,
    })

    await expect(resolvePlateAction("abc-123")).rejects.toThrow(
      "NEXT_REDIRECT:/admin/vehiculos/nuevo?patente=ABC123"
    )
    expect(redirectMock).toHaveBeenCalledWith(
      "/admin/vehiculos/nuevo?patente=ABC123"
    )
  })
})

describe("QuickPlateAction", () => {
  beforeEach(() => {
    redirectMock.mockClear()
    getUserMock.mockReset()
    maybeSingleMock.mockReset()
  })

  it("shows inline error on invalid plate and does not submit", async () => {
    const user = userEvent.setup()
    render(<QuickPlateAction />)

    await user.type(
      screen.getByPlaceholderText("Ingresá una patente (ej. AB123CD o ABC123)"),
      "123"
    )
    await user.click(screen.getByRole("button", { name: "Registrar visita" }))

    expect(screen.getByRole("alert")).toHaveTextContent(PLATE_VALIDATION_ERROR)
    expect(getUserMock).not.toHaveBeenCalled()
  })

  it("submits normalized plate and displays server error when unauthenticated", async () => {
    const user = userEvent.setup()
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: new Error("expired"),
    })

    render(<QuickPlateAction />)

    await user.type(
      screen.getByPlaceholderText("Ingresá una patente (ej. AB123CD o ABC123)"),
      "ab 123 cd"
    )
    await user.click(screen.getByRole("button", { name: "Registrar visita" }))

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Tu sesión expiró. Volvé a ingresar."
      )
    })
  })
})

describe("dashboard widgets", () => {
  beforeEach(() => {
    replaceMock.mockReset()
  })

  it("renders all four KPI cards with formatted metrics", () => {
    render(<DashboardKpis kpis={SAMPLE_STATS.kpis} />)

    expect(screen.getByText("Visitas hoy")).toBeInTheDocument()
    expect(screen.getByText("6")).toBeInTheDocument()
    expect(screen.getByText("Esta semana")).toBeInTheDocument()
    expect(screen.getByText("24")).toBeInTheDocument()
    expect(screen.getByText("Este mes")).toBeInTheDocument()
    expect(screen.getByText("89")).toBeInTheDocument()
    expect(screen.getByText("Vehículos atendidos")).toBeInTheDocument()
    expect(screen.getByText("74 / 412")).toBeInTheDocument()
  })

  it("renders launch-day Empty states when counts are zero", () => {
    render(
      <>
        <VisitsChart
          series={[{ date: "2026-11-12", label: "12/11", count: 0 }]}
          seriesMode="30d"
        />
        <TopCategoriesChart categories={[]} period="month" />
        <TopModelsChart models={[]} period="month" />
        <UpcomingServicesCard services={[]} />
        <RecentVisitsTable visits={[]} />
      </>
    )

    expect(
      screen.getAllByText("Todavía no hay visitas registradas")
    ).toHaveLength(4)
    expect(screen.getByText("No hay vencimientos próximos")).toBeInTheDocument()
  })

  it("updates URL search param when switching VisitsChart series tab", async () => {
    const user = userEvent.setup()
    render(<VisitsChart series={SAMPLE_STATS.visits_series} seriesMode="30d" />)

    await user.click(screen.getByRole("tab", { name: "Semanas" }))
    expect(replaceMock).toHaveBeenCalledWith(
      "/admin?series=weeks&period=month",
      {
        scroll: false,
      }
    )
  })

  it("renders TopCategoriesChart with data and updates URL search param on period change", async () => {
    const user = userEvent.setup()
    render(
      <TopCategoriesChart
        categories={SAMPLE_STATS.top_categories}
        period="month"
      />
    )

    expect(screen.getByText("Trabajos más frecuentes")).toBeInTheDocument()
    const trigger = screen.getByRole("combobox", {
      name: "Período de trabajos más frecuentes",
    })
    await user.click(trigger)
    await user.click(
      await screen.findByRole("option", { name: "Últimos 3 meses" })
    )

    expect(replaceMock).toHaveBeenCalledWith("/admin?series=30d&period=3m", {
      scroll: false,
    })
  })

  it("renders top models, upcoming services with overdue/upcoming badges, and recent visits table", () => {
    render(
      <>
        <TopModelsChart models={SAMPLE_STATS.top_models} period="month" />
        <UpcomingServicesCard
          services={SAMPLE_STATS.upcoming_services}
          now={new Date("2026-11-15T15:00:00Z")}
        />
        <RecentVisitsTable visits={SAMPLE_STATS.recent_visits} />
      </>
    )

    expect(screen.getAllByText("Volkswagen Gol Trend")).toHaveLength(2)
    expect(screen.getByText("19")).toBeInTheDocument()
    expect(screen.getByText("Toyota Hilux")).toBeInTheDocument()
    expect(screen.getByText("14")).toBeInTheDocument()

    expect(screen.getByText("Vencido")).toBeInTheDocument()
    expect(screen.getByText("Próximo")).toBeInTheDocument()
    expect(screen.getByText("01/11/2026")).toBeInTheDocument()
    expect(screen.getByText("95.000 km")).toBeInTheDocument()
    expect(screen.getByText("05/12/2026")).toBeInTheDocument()

    expect(
      screen.getByRole("link", { name: "Ver todos los vehículos" })
    ).toHaveAttribute("href", "/admin/vehiculos")
    expect(screen.getByText("12/11/2026")).toBeInTheDocument()
    expect(screen.getByText("85.230 km")).toBeInTheDocument()
    expect(screen.getByText("Service general")).toBeInTheDocument()
    expect(screen.getByText("Frenos")).toBeInTheDocument()
  })
})
