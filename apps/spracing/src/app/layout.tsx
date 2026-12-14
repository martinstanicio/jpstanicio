import "@workspace/ui/globals.css"
import "@workspace/ui/themes/spracing.css"

import { Toaster } from "@workspace/ui/components/sonner"
import { ThemeProvider } from "@workspace/ui/components/theme-provider"
import { cn } from "@workspace/ui/lib/utils"
import type { Metadata } from "next"
import { Barlow_Condensed, Inter, JetBrains_Mono } from "next/font/google"
import type { ReactNode } from "react"
import { getSiteUrl } from "@/lib/site"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-barlow-condensed",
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
    default: "SP Racing — Taller Mecánico en Villa Crespo",
    template: "%s · SP Racing",
  },
  description:
    "Diagnóstico computarizado, mantenimiento preventivo y reparación integral en Villa Crespo. Consultá el historial de servicio de tu vehículo por patente.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/",
    siteName: "SP Racing",
    title: "SP Racing — Taller Mecánico en Villa Crespo",
    description:
      "Mecánica de precisión y service documentado por patente en Villa Crespo, CABA.",
    images: [
      {
        url: "/images/hero-workshop.webp",
        width: 438,
        height: 358,
        alt: "Taller mecánico SP Racing en Villa Crespo",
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
      className={cn(
        inter.variable,
        barlowCondensed.variable,
        jetbrainsMono.variable
      )}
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
