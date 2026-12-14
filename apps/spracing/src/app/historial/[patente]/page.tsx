import { formatPlateDisplay } from "@workspace/core"
import type { Metadata } from "next"
import { permanentRedirect } from "next/navigation"
import { PublicHistoryView } from "@/components/public-history-view"
import { loadBusinessInfo } from "@/lib/business"
import { resolvePlateRoute } from "@/lib/historial-routing"
import { loadVehicleHistory } from "@/lib/vehicle-history"

export const dynamic = "force-dynamic"

type HistorialPageProps = {
  params: Promise<{ patente: string }>
}

export async function generateMetadata({
  params,
}: HistorialPageProps): Promise<Metadata> {
  const { patente } = await params
  const resolution = resolvePlateRoute(patente)
  const title =
    resolution.kind === "invalid"
      ? "Patente inválida"
      : `Historial ${formatPlateDisplay(resolution.canonical)}`

  return {
    title,
    description: "Historial público de servicio automotor en SP Racing.",
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function HistorialPage({ params }: HistorialPageProps) {
  const { patente } = await params
  const resolution = resolvePlateRoute(patente)

  if (resolution.kind === "redirect") {
    permanentRedirect(`/historial/${resolution.canonical}`)
  }

  if (resolution.kind === "invalid") {
    const business = await loadBusinessInfo()
    return <PublicHistoryView state={{ kind: "invalid" }} business={business} />
  }

  const [history, business] = await Promise.all([
    loadVehicleHistory(resolution.canonical),
    loadBusinessInfo(),
  ])

  if (!history) {
    return (
      <PublicHistoryView
        state={{ kind: "not-found", plate: resolution.canonical }}
        business={business}
      />
    )
  }

  return (
    <PublicHistoryView state={{ kind: "found", history }} business={business} />
  )
}
