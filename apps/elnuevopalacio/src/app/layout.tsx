import "@workspace/ui/globals.css"
import "@workspace/ui/themes/elnuevopalacio.css"

import { Toaster } from "@workspace/ui/components/sonner"
import { ThemeProvider } from "@workspace/ui/components/theme-provider"
import { cn } from "@workspace/ui/lib/utils"
import type { Metadata } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import type { ReactNode } from "react"
import { getSiteUrl } from "@/lib/site"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-mono",
  display: "swap",
})

const siteUrl = getSiteUrl()

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "El Nuevo Palacio — Casa de Repuestos en Villa Crespo",
    template: "%s · El Nuevo Palacio",
  },
  description:
    "Repuestos originales y alternativos para todas las marcas en Villa Crespo. Stock permanente en frenos, suspensión, motor, filtros y lubricantes.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/",
    siteName: "El Nuevo Palacio",
    title: "El Nuevo Palacio — Casa de Repuestos en Villa Crespo",
    description:
      "Repuestos automotor originales y alternativos para todas las marcas en Villa Crespo, CABA.",
    images: [
      {
        url: "/images/hero-store.webp",
        width: 438,
        height: 338,
        alt: "Mostrador de repuestos El Nuevo Palacio en Villa Crespo",
      },
    ],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html
      lang="es-AR"
      suppressHydrationWarning
      className={cn(inter.variable, jetbrainsMono.variable)}
    >
      <body>
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
