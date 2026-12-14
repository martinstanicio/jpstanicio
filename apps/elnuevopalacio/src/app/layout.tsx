import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "El Nuevo Palacio — Repuestos Automotor",
  description: "Repuestos automotor para todas las marcas.",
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
