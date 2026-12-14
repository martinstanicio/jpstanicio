"use client"

import {
  type AdminNavItem,
  AdminShell,
  type AdminShellLinkProps,
} from "@workspace/ui/blocks"
import { BadgeCheck, Car, LayoutGrid, Shapes, Store } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"

const NAV_ITEMS: readonly AdminNavItem[] = [
  {
    label: "Inicio",
    href: "/admin",
    icon: <LayoutGrid aria-hidden="true" />,
  },
  {
    label: "Vehículos",
    href: "/admin/vehiculos",
    icon: <Car aria-hidden="true" />,
  },
  {
    label: "Categorías",
    href: "/admin/categorias",
    icon: <Shapes aria-hidden="true" />,
  },
  {
    label: "Marcas",
    href: "/admin/marcas",
    icon: <BadgeCheck aria-hidden="true" />,
  },
  {
    label: "Negocio",
    href: "/admin/negocio",
    icon: <Store aria-hidden="true" />,
  },
]

function AdminNextLink({ href, children, ...props }: AdminShellLinkProps) {
  return (
    <Link href={href} {...props}>
      {children}
    </Link>
  )
}

export type AdminNavShellProps = {
  brand: ReactNode
  userDisplayName: string
  userSubtitle?: string
  siteHref: string
  onSignOut: () => void | Promise<void>
  children: ReactNode
}

/**
 * Client wrapper connecting `AdminShell` with Next.js `usePathname` and `Link`.
 */
export function AdminNavShell({
  brand,
  userDisplayName,
  userSubtitle,
  siteHref,
  onSignOut,
  children,
}: AdminNavShellProps) {
  const pathname = usePathname()

  return (
    <AdminShell
      brand={brand}
      navItems={NAV_ITEMS}
      userDisplayName={userDisplayName}
      userSubtitle={userSubtitle}
      siteHref={siteHref}
      currentPath={pathname ?? undefined}
      linkComponent={AdminNextLink}
      onSignOut={onSignOut}
    >
      {children}
    </AdminShell>
  )
}
