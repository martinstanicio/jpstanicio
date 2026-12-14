import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "SP Racing — Taller Mecánico",
  description: "Consultá el historial de servicio de tu vehículo por patente.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  )
}
