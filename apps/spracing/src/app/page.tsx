import { ContactHoursSection } from "@workspace/business-info/contact-hours-section"
import { BusinessJsonLd } from "@workspace/business-info/json-ld"
import { LocationSection } from "@workspace/business-info/location-section"
import { RelatedBusinessSection } from "@workspace/business-info/related-business-section"
import { buildWhatsAppUrl } from "@workspace/core"
import {
  LandingFooter,
  type LandingFooterLink,
  LandingHeader,
  LandingHero,
  type ServiceGridItem,
  ServicesGrid,
} from "@workspace/ui/blocks"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Car,
  Disc,
  Droplets,
  MessageCircle,
  Phone,
  ScanLine,
  Settings,
  Snowflake,
  Wrench,
  Zap,
} from "lucide-react"
import Image from "next/image"
import { BrandLogo, RelatedElNuevoPalacioLogo } from "@/components/brand-logo"
import { PlateLookupForm } from "@/components/plate-lookup-form"
import { loadBusinessInfo } from "@/lib/business"
import { getSiteUrl } from "@/lib/site"

const NAV_ITEMS = [
  { label: "Servicios", href: "#servicios" },
  { label: "Ubicación", href: "#ubicacion" },
  { label: "Contacto", href: "#contacto" },
] as const

const WORKSHOP_SERVICES: readonly ServiceGridItem[] = [
  {
    title: "Mecánica general",
    description:
      "Embragues, pérdidas de fluidos, juntas, refrigeración y puesta a punto integral.",
    icon: <Wrench className="size-5" aria-hidden="true" />,
  },
  {
    title: "Service general",
    description:
      "Cambio de aceite sintético, filtros de aire, aceite, combustible y habitáculo.",
    icon: <Droplets className="size-5" aria-hidden="true" />,
  },
  {
    title: "Frenos",
    description:
      "Pastillas, discos, campanas, rectificado, purgado y control de circuito ABS.",
    icon: <Disc className="size-5" aria-hidden="true" />,
  },
  {
    title: "Suspensión",
    description:
      "Amortiguadores, espirales, bujes, rótulas, extremos y tren delantero completo.",
    icon: <Car className="size-5" aria-hidden="true" />,
  },
  {
    title: "Distribución",
    description:
      "Kits de correa o cadena, tensores, bomba de agua y control de sincronización.",
    icon: <Settings className="size-5" aria-hidden="true" />,
  },
  {
    title: "Diagnóstico y escáner",
    description:
      "Lectura de fallas electrónicas, inyección, sensores y borrado de códigos.",
    icon: <ScanLine className="size-5" aria-hidden="true" />,
  },
  {
    title: "Electricidad",
    description:
      "Alternadores, burros de arranque, baterías, fusibleras e iluminación.",
    icon: <Zap className="size-5" aria-hidden="true" />,
  },
  {
    title: "Aire acondicionado",
    description:
      "Carga de gas, detección de fugas, compresores y limpieza de circuito.",
    icon: <Snowflake className="size-5" aria-hidden="true" />,
  },
]

function formatPhoneHref(phone: string): string {
  return `tel:${phone.replace(/[\s()-]/g, "")}`
}

export default async function HomePage() {
  const business = await loadBusinessInfo()
  const siteUrl = getSiteUrl()
  const relatedSiteUrl = process.env.NEXT_PUBLIC_RELATED_SITE_URL?.trim() || ""
  const whatsappUrl = business.whatsappNumber
    ? buildWhatsAppUrl(business.whatsappNumber, business.whatsappMessage)
    : ""
  const phone = business.phone?.trim() ?? ""
  const address = business.address?.trim() ?? ""

  const contactLineParts = [address, phone].filter(Boolean)
  const contactLine =
    contactLineParts.length > 0 ? contactLineParts.join(" · ") : null

  const footerLinks: LandingFooterLink[] = [
    ...(relatedSiteUrl
      ? [{ label: "El Nuevo Palacio", href: relatedSiteUrl, external: true }]
      : []),
    { label: "Acceso personal", href: "/admin/login" },
  ]

  const heroActions =
    whatsappUrl || phone ? (
      <>
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <MessageCircle aria-hidden="true" />
            <span>Escribinos por WhatsApp</span>
          </a>
        ) : null}

        {phone ? (
          <a
            href={formatPhoneHref(phone)}
            className={buttonVariants({ variant: "ghost" })}
          >
            <Phone aria-hidden="true" />
            <span>{phone}</span>
          </a>
        ) : null}
      </>
    ) : null

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <LandingHeader
        brand={<BrandLogo />}
        navItems={NAV_ITEMS}
        mobileMenuTitle="SP Racing"
        mobileAction={
          whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants()}
            >
              <MessageCircle aria-hidden="true" />
              <span>Escribinos por WhatsApp</span>
            </a>
          ) : null
        }
      />

      <main id="main-content" className="flex-1">
        <LandingHero
          title="Mecánica de precisión y service documentado para tu auto"
          displayClassName="font-display uppercase italic"
          description="Diagnóstico computarizado, mantenimiento preventivo y reparación integral en Villa Crespo. Cada visita queda registrada por patente para que vos o un futuro comprador consulten el historial cuando lo necesiten."
          primarySlot={<PlateLookupForm />}
          actions={heroActions}
          media={
            <Image
              src="/images/hero-workshop.webp"
              alt="Taller mecánico SP Racing en Villa Crespo"
              width={438}
              height={358}
              priority
              className="h-auto w-full object-cover"
            />
          }
        />

        <ServicesGrid
          id="servicios"
          title="Servicios del taller"
          titleClassName="font-display uppercase"
          description="Atención multimarca para autos y camionetas con repuestos de primera línea y registro digital de cada trabajo."
          columns={4}
          items={WORKSHOP_SERVICES}
        />

        <LocationSection business={business} />

        <ContactHoursSection business={business} />

        <RelatedBusinessSection
          currentSlug="spracing"
          logo={<RelatedElNuevoPalacioLogo />}
        />
      </main>

      <LandingFooter
        brandLogo={<BrandLogo showSubtitle={false} />}
        brandTitle="SP Racing · Taller Mecánico"
        contactLine={contactLine}
        links={footerLinks}
        copyright="© 2026 Grupo Automotriz"
      />

      <BusinessJsonLd business={business} url={siteUrl} />
    </div>
  )
}
