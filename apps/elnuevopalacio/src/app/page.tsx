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
  Package,
  Phone,
  Settings,
  Zap,
} from "lucide-react"
import Image from "next/image"
import { BrandLogo, RelatedWorkshopLogo } from "@/components/brand-logo"
import { loadBusinessInfo } from "@/lib/business"
import { getSiteUrl } from "@/lib/site"

const NAV_ITEMS = [
  { label: "Repuestos", href: "#repuestos" },
  { label: "Ubicación", href: "#ubicacion" },
  { label: "Contacto", href: "#contacto" },
] as const

const PARTS_CATEGORIES: readonly ServiceGridItem[] = [
  {
    title: "Motor",
    description:
      "Kits de distribución, juntas, bombas de agua, correas, tensores y válvulas.",
    icon: <Settings className="size-5" aria-hidden="true" />,
  },
  {
    title: "Frenos",
    description:
      "Pastillas, discos ventilados y sólidos, cilindros, flexibles y líquido DOT 4.",
    icon: <Disc className="size-5" aria-hidden="true" />,
  },
  {
    title: "Suspensión",
    description:
      "Amortiguadores, espirales, parrillas, extremos de dirección, rótulas y bujes.",
    icon: <Car className="size-5" aria-hidden="true" />,
  },
  {
    title: "Filtros y lubricantes",
    description:
      "Aceites sintéticos y semisintéticos, filtros de aire, aceite, nafta y habitáculo.",
    icon: <Droplets className="size-5" aria-hidden="true" />,
  },
  {
    title: "Electricidad",
    description:
      "Baterías, bujías, bobinas de encendido, sensores, lámparas y fusibles.",
    icon: <Zap className="size-5" aria-hidden="true" />,
  },
  {
    title: "Accesorios",
    description:
      "Escobillas limpiaparabrisas, refrigerantes, aditivos, cubre asientos y kits reglamentarios.",
    icon: <Package className="size-5" aria-hidden="true" />,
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
      ? [{ label: "SP Racing", href: relatedSiteUrl, external: true }]
      : []),
    { label: "Acceso personal", href: "/admin/login" },
  ]

  const primaryHref = whatsappUrl || "#contacto"
  const isExternalWhatsapp = Boolean(whatsappUrl)

  const heroActions = (
    <>
      <a
        href={primaryHref}
        target={isExternalWhatsapp ? "_blank" : undefined}
        rel={isExternalWhatsapp ? "noopener noreferrer" : undefined}
        className={buttonVariants()}
      >
        <MessageCircle aria-hidden="true" />
        <span>Consultá por repuestos</span>
      </a>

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
  )

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <LandingHeader
        brand={<BrandLogo />}
        navItems={NAV_ITEMS}
        mobileMenuTitle="El Nuevo Palacio"
        mobileAction={
          whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants()}
            >
              <MessageCircle aria-hidden="true" />
              <span>Consultá por repuestos</span>
            </a>
          ) : null
        }
      />

      <main id="main-content" className="flex-1">
        <LandingHero
          title="Repuestos originales y alternativos para todas las marcas"
          description="Stock permanente en frenos, suspensión, motor, filtros y lubricantes. Asesoramiento directo por mostrador y WhatsApp para particulares y talleres en Villa Crespo."
          actions={heroActions}
          media={
            <Image
              src="/images/hero-store.webp"
              alt="Mostrador de repuestos El Nuevo Palacio en Villa Crespo"
              width={438}
              height={338}
              priority
              className="h-auto w-full object-cover"
            />
          }
        />

        <ServicesGrid
          id="repuestos"
          title="Líneas de repuestos"
          description="Trabajamos con todas las marcas nacionales e importadas: Volkswagen, Ford, Chevrolet, Fiat, Renault, Peugeot, Toyota y más."
          badge="Todas las marcas"
          columns={3}
          items={PARTS_CATEGORIES}
        />

        <LocationSection business={business} />

        <ContactHoursSection business={business} />

        <RelatedBusinessSection
          currentSlug="elnuevopalacio"
          logo={<RelatedWorkshopLogo />}
        />
      </main>

      <LandingFooter
        brandLogo={<BrandLogo showSubtitle={false} />}
        brandTitle="El Nuevo Palacio · Casa de Repuestos"
        contactLine={contactLine}
        links={footerLinks}
        copyright="© 2026 Grupo Automotriz"
      />

      <BusinessJsonLd business={business} url={siteUrl} />
    </div>
  )
}
