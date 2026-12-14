"use client"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { ThemeToggle } from "@workspace/ui/components/theme-toggle"
import { ExternalLink, LogOut, User } from "lucide-react"
import {
  type ComponentProps,
  type ComponentType,
  type ReactNode,
  useTransition,
} from "react"

export type AdminNavItem = {
  label: string
  href: string
  icon: ReactNode
  /** Optional explicit active override; otherwise matched against `currentPath`. */
  active?: boolean
  /** Match subpaths (`currentPath.startsWith(href + "/")`); defaults to `href !== "/admin"`. */
  matchPrefix?: boolean
}

export type AdminShellLinkProps = Omit<ComponentProps<"a">, "href"> & {
  href: string
}

export type AdminShellProps = {
  /** Brand lockup rendered at the top of the sidebar and mobile bar. */
  brand: ReactNode
  /** Navigation items rendered in the primary sidebar menu. */
  navItems: readonly AdminNavItem[]
  /** Signed-in staff member's display name shown in the user menu. */
  userDisplayName: string
  /** Optional secondary label shown under the user display name. */
  userSubtitle?: string
  /** Public storefront/workshop URL for the `Ver sitio` action. */
  siteHref: string
  /** Account settings route; defaults to `"/admin/cuenta"`. */
  accountHref?: string
  /** Current pathname used to highlight the active navigation item. */
  currentPath?: string
  /** Optional custom link component (e.g. `next/link`). Defaults to `<a>`. */
  linkComponent?: ComponentType<AdminShellLinkProps>
  /** Sign-out handler (e.g. `@workspace/auth` `signOutAction`). */
  onSignOut: () => void | Promise<void>
  children: ReactNode
}

function DefaultLink({ href, children, ...props }: AdminShellLinkProps) {
  return (
    <a href={href} {...props}>
      {children}
    </a>
  )
}

function ExternalSiteLink({ href, children, ...props }: AdminShellLinkProps) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  )
}

function isNavItemActive(item: AdminNavItem, currentPath?: string): boolean {
  if (item.active !== undefined) {
    return item.active
  }
  if (!currentPath) {
    return false
  }
  if (currentPath === item.href) {
    return true
  }
  const shouldMatchPrefix = item.matchPrefix ?? item.href !== "/admin"
  return shouldMatchPrefix && currentPath.startsWith(`${item.href}/`)
}

type AdminShellInnerProps = Omit<AdminShellProps, "linkComponent"> & {
  accountHref: string
  linkComponent: ComponentType<AdminShellLinkProps>
}

function AdminShellInner({
  brand,
  navItems,
  userDisplayName,
  userSubtitle,
  siteHref,
  accountHref,
  currentPath,
  linkComponent: LinkComp,
  onSignOut,
  children,
}: AdminShellInnerProps) {
  const { setOpenMobile } = useSidebar()
  const [isSigningOut, startSignOutTransition] = useTransition()

  const homeHref = navItems[0]?.href ?? "/admin"
  const isAccountActive =
    currentPath === accountHref ||
    Boolean(currentPath?.startsWith(`${accountHref}/`))

  function closeMobile() {
    setOpenMobile(false)
  }

  function handleSignOut() {
    closeMobile()
    startSignOutTransition(async () => {
      await onSignOut()
    })
  }

  return (
    <>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader>
          <LinkComp
            href={homeHref}
            onClick={closeMobile}
            className="focus-visible:ring-sidebar-ring flex items-center gap-2.5 rounded-md p-2 outline-none focus-visible:ring-2"
          >
            {brand}
          </LinkComp>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isNavItemActive(item, currentPath)}
                      render={
                        <LinkComp href={item.href} onClick={closeMobile} />
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter>
          <SidebarSeparator />

          <div className="flex items-center justify-between gap-2 px-2 py-2">
            <div className="flex min-w-0 flex-col">
              <span className="text-sidebar-foreground truncate text-sm font-medium">
                {userDisplayName}
              </span>
              {userSubtitle ? (
                <span className="text-muted-foreground truncate text-xs">
                  {userSubtitle}
                </span>
              ) : null}
            </div>

            <ThemeToggle />
          </div>

          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={isAccountActive}
                render={<LinkComp href={accountHref} onClick={closeMobile} />}
              >
                <User aria-hidden="true" />
                <span>Mi cuenta</span>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  <ExternalSiteLink href={siteHref} onClick={closeMobile} />
                }
              >
                <ExternalLink aria-hidden="true" />
                <span>Ver sitio</span>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                onClick={handleSignOut}
                disabled={isSigningOut}
              >
                <LogOut
                  className="text-destructive dark:text-destructive-foreground"
                  aria-hidden="true"
                />
                <span className="text-destructive dark:text-destructive-foreground">
                  {isSigningOut ? "Saliendo..." : "Cerrar sesión"}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="bg-background sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger aria-label="Abrir menú" />
            <LinkComp
              href={homeHref}
              className="focus-visible:ring-ring flex min-w-0 items-center gap-2 rounded-md outline-none focus-visible:ring-2"
            >
              {brand}
            </LinkComp>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Menú de usuario"
                  />
                }
              >
                <User aria-hidden="true" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{userDisplayName}</DropdownMenuLabel>
                  <DropdownMenuItem render={<LinkComp href={accountHref} />}>
                    <User aria-hidden="true" />
                    <span>Mi cuenta</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={<ExternalSiteLink href={siteHref} />}
                  >
                    <ExternalLink aria-hidden="true" />
                    <span>Ver sitio</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                  >
                    <LogOut aria-hidden="true" />
                    <span>
                      {isSigningOut ? "Saliendo..." : "Cerrar sesión"}
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </SidebarInset>
    </>
  )
}

/**
 * Shared staff admin shell combining a persistent left sidebar on desktop,
 * mobile top bar + drawer (`Sidebar`/`Sheet`), and user account/theme controls.
 */
export function AdminShell({
  accountHref = "/admin/cuenta",
  linkComponent = DefaultLink,
  ...props
}: AdminShellProps) {
  return (
    <SidebarProvider>
      <AdminShellInner
        {...props}
        accountHref={accountHref}
        linkComponent={linkComponent}
      />
    </SidebarProvider>
  )
}
