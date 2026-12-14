import type { BusinessInfo } from "@workspace/business-info/queries"
import {
  PLATE_VALIDATION_ERROR,
  buildWhatsAppUrl,
  formatDateAR,
  formatKmAR,
  formatPlateDisplay,
  isServiceOverdue,
} from "@workspace/core"
import type { PublicVehicleHistory, PublicVisit } from "@workspace/supabase"
import { Badge } from "@workspace/ui/components/badge"
import { buttonVariants } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { LicensePlateBadge } from "@workspace/ui/components/license-plate-badge"
import { Separator } from "@workspace/ui/components/separator"
import { ThemeToggle } from "@workspace/ui/components/theme-toggle"
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  Clock,
  MessageCircle,
  Phone,
  SearchX,
  Wrench,
} from "lucide-react"
import Link from "next/link"
import { BrandLogo } from "@/components/brand-logo"
import { HistoryShareButton } from "@/components/history-share-button"
import { PlateLookupForm } from "@/components/plate-lookup-form"

export type PublicHistoryViewState =
  | { kind: "found"; history: PublicVehicleHistory }
  | { kind: "not-found"; plate: string }
  | { kind: "invalid" }

export type PublicHistoryViewProps = {
  state: PublicHistoryViewState
  business: BusinessInfo
  /** Optional clock override for deterministic `isServiceOverdue` evaluation in tests. */
  now?: Date
}

function formatPhoneHref(phone: string): string {
  return `tel:${phone.replace(/[\s()-]/g, "")}`
}

function getUniqueCategories(visit: PublicVisit): string[] {
  const seen = new Set<string>()
  const categories: string[] = []
  for (const item of visit.items) {
    const trimmed = item.category.trim()
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed)
      categories.push(trimmed)
    }
  }
  return categories
}

function VisitCard({ visit }: { visit: PublicVisit }) {
  const categories = getUniqueCategories(visit)
  const descriptions = visit.items
    .map((item) => item.description?.trim() ?? "")
    .filter(Boolean)
  const partsList = visit.items
    .map((item) => item.parts?.trim() ?? "")
    .filter(Boolean)

  return (
    <Card className="break-inside-avoid">
      <CardHeader className="border-b">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <time
              dateTime={visit.visit_date}
              className="text-foreground font-mono text-sm font-bold"
            >
              {formatDateAR(visit.visit_date)}
            </time>
            <Badge variant="secondary" size="lg">
              <span className="font-mono">{formatKmAR(visit.odometer_km)}</span>
            </Badge>
          </div>

          {categories.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((category) => (
                <Badge
                  key={category}
                  variant="secondary"
                  radius="full"
                  size="lg"
                >
                  {category}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      </CardHeader>

      <CardContent>
        {descriptions.length > 0 ? (
          <ul className="text-foreground flex flex-col gap-1.5 text-sm leading-relaxed">
            {descriptions.map((description, index) => (
              <li key={index}>{description}</li>
            ))}
          </ul>
        ) : null}

        {partsList.length > 0 ? (
          <p className="text-muted-foreground text-xs leading-relaxed">
            <span className="text-foreground font-medium">Repuestos:</span>{" "}
            {partsList.join(", ")}
          </p>
        ) : null}

        {descriptions.length === 0 && partsList.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Trabajo registrado en el taller.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

function FoundHistoryContent({
  history,
  whatsappUrl,
  phone,
  now,
}: {
  history: PublicVehicleHistory
  whatsappUrl: string
  phone: string
  now?: Date
}) {
  const vehicleNameParts = [
    history.make,
    history.model,
    history.version,
  ].filter(Boolean)
  const vehicleTitle = `${vehicleNameParts.join(" ")} · ${history.year}`
  const latestVisit = history.visits[0] ?? null
  const identitySubtitle = latestVisit
    ? `Registro verificado en SP Racing · Último ingreso: ${formatDateAR(latestVisit.visit_date)} (${formatKmAR(latestVisit.odometer_km)})`
    : "Registro verificado en SP Racing"

  const nextService =
    history.next_service &&
    (history.next_service.date || history.next_service.km !== null)
      ? history.next_service
      : null

  const nextServiceParts = nextService
    ? [
        nextService.date ? formatDateAR(nextService.date) : null,
        nextService.km !== null ? formatKmAR(nextService.km) : null,
      ].filter((part): part is string => Boolean(part))
    : []

  const overdue = nextService?.date
    ? isServiceOverdue(nextService.date, now)
    : false

  const visitCountLabel =
    history.visits.length === 1
      ? "1 visita"
      : `${history.visits.length} visitas`

  return (
    <>
      <Card>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <LicensePlateBadge plate={history.plate} size="lg" />
              <div className="flex flex-col gap-1">
                <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
                  {vehicleTitle}
                </h1>
                <p className="text-muted-foreground text-sm">
                  {identitySubtitle}
                </p>
              </div>
            </div>

            <HistoryShareButton
              plate={history.plate}
              vehicleLabel={vehicleTitle}
            />
          </div>

          <div className="flex flex-col gap-4 border-t pt-4 print:hidden">
            <PlateLookupForm variant="compact" />
          </div>
        </CardContent>
      </Card>

      {nextService && nextServiceParts.length > 0 ? (
        <section
          aria-label="Próximo service recomendado"
          className={
            overdue
              ? "border-destructive/40 bg-destructive/10 flex flex-wrap items-center justify-between gap-4 rounded-xl border px-6 py-4"
              : "border-warning/40 bg-warning/10 flex flex-wrap items-center justify-between gap-4 rounded-xl border px-6 py-4"
          }
        >
          <div className="flex items-center gap-4">
            <div
              className={
                overdue
                  ? "bg-destructive/15 text-destructive flex size-10 shrink-0 items-center justify-center rounded-lg"
                  : "bg-warning/20 text-warning-foreground dark:text-warning flex size-10 shrink-0 items-center justify-center rounded-lg"
              }
            >
              <CalendarClock className="size-5" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-0.5">
              <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                Próximo service recomendado
              </p>
              <p className="text-foreground font-mono text-lg font-bold">
                {nextServiceParts.join(" · ")}
              </p>
            </div>
          </div>

          <Badge
            variant={overdue ? "destructive" : "warning-light"}
            radius="full"
            size="lg"
          >
            {overdue ? (
              <AlertTriangle aria-hidden="true" />
            ) : (
              <Clock aria-hidden="true" />
            )}
            <span>{overdue ? "Vencido" : "Próximo"}</span>
          </Badge>
        </section>
      ) : null}

      <section
        aria-labelledby="historial-visitas-heading"
        className="flex flex-col gap-4"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="historial-visitas-heading"
            className="text-foreground text-lg font-semibold tracking-tight"
          >
            Historial · {visitCountLabel}
          </h2>
          {history.visits.length > 0 ? (
            <span className="text-muted-foreground text-xs">
              Más recientes primero
            </span>
          ) : null}
        </div>

        {history.visits.length === 0 ? (
          <Card>
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Wrench aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Todavía no hay visitas registradas</EmptyTitle>
                <EmptyDescription>
                  El vehículo está registrado en SP Racing, pero aún no cuenta
                  con visitas de servicio cargadas.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {history.visits.map((visit, index) => (
              <VisitCard
                key={`${visit.visit_date}-${visit.odometer_km}-${index}`}
                visit={visit}
              />
            ))}
          </div>
        )}
      </section>

      {whatsappUrl || phone ? (
        <Card className="print:hidden">
          <CardContent>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <h2 className="text-foreground text-base font-semibold">
                  ¿Te toca el service?
                </h2>
                <p className="text-muted-foreground text-sm">
                  Escribinos directo para coordinar tu próximo ingreso al
                  taller.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-success text-invert-foreground hover:bg-success/90 focus-visible:ring-ring inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap shadow-xs transition-colors outline-none focus-visible:ring-3"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                ) : null}

                {!whatsappUrl && phone ? (
                  <a
                    href={formatPhoneHref(phone)}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    <Phone aria-hidden="true" />
                    <span>{phone}</span>
                  </a>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </>
  )
}

/**
 * Renders the public `/historial/[patente]` view in found, not-found, or
 * invalid-plate states using only strictly whitelisted public vehicle fields.
 */
export function PublicHistoryView({
  state,
  business,
  now,
}: PublicHistoryViewProps) {
  const phone = business.phone?.trim() ?? ""
  const address = business.address?.trim() ?? ""
  const footerContact = [business.name, address, phone]
    .filter(Boolean)
    .join(" · ")
  const whatsappUrl = business.whatsappNumber
    ? buildWhatsAppUrl(business.whatsappNumber, business.whatsappMessage)
    : ""

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <header className="bg-background/95 sticky top-0 z-40 w-full border-b backdrop-blur-sm print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-4 px-4">
          <Link
            href="/"
            className="focus-visible:ring-ring flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-2"
          >
            <BrandLogo subtitle="Historial de servicio" />
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8"
      >
        <div className="hidden items-center justify-between border-b pb-4 print:flex">
          <BrandLogo subtitle="Historial de servicio" />
          {footerContact ? (
            <p className="text-muted-foreground text-xs">{footerContact}</p>
          ) : null}
        </div>

        {state.kind === "found" ? (
          <FoundHistoryContent
            history={state.history}
            whatsappUrl={whatsappUrl}
            phone={phone}
            now={now}
          />
        ) : null}

        {state.kind === "not-found" ? (
          <Card>
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchX aria-hidden="true" />
                </EmptyMedia>
                <LicensePlateBadge plate={state.plate} size="md" />
                <EmptyTitle>Sin registros encontrados</EmptyTitle>
                <EmptyDescription>
                  No encontramos registros para{" "}
                  {formatPlateDisplay(state.plate)} en SP Racing. Si atendiste
                  tu vehículo recientemente o tenés dudas, escribinos.
                </EmptyDescription>
              </EmptyHeader>

              <EmptyContent className="max-w-md">
                <PlateLookupForm variant="compact" label="Otra patente:" />

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-success text-invert-foreground hover:bg-success/90 focus-visible:ring-ring inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap shadow-xs transition-colors outline-none focus-visible:ring-3"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  ) : null}

                  <Link
                    href="/"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Volver al inicio
                  </Link>
                </div>
              </EmptyContent>
            </Empty>
          </Card>
        ) : null}

        {state.kind === "invalid" ? (
          <Card>
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <AlertCircle aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Patente inválida</EmptyTitle>
                <EmptyDescription>
                  {PLATE_VALIDATION_ERROR}. Verificá que corresponda a un auto o
                  camioneta (Mercosur AB123CD o clásico ABC123).
                </EmptyDescription>
              </EmptyHeader>

              <EmptyContent className="max-w-md">
                <PlateLookupForm variant="compact" label="Otra patente:" />

                <Link
                  href="/"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Volver al inicio
                </Link>
              </EmptyContent>
            </Empty>
          </Card>
        ) : null}
      </main>

      <footer className="mx-auto w-full max-w-4xl px-4 pb-8">
        <Separator />
        <div className="flex flex-col items-start justify-between gap-3 pt-6 sm:flex-row sm:items-center">
          <p className="text-muted-foreground text-xs">
            {footerContact || business.name}
          </p>
          <Link
            href="/"
            className="text-primary focus-visible:ring-ring rounded-sm text-xs font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none print:hidden"
          >
            Volver al inicio
          </Link>
        </div>
      </footer>
    </div>
  )
}
