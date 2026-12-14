import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Car, LayoutGrid, Store } from "lucide-react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const setThemeMock = vi.fn()

vi.mock("next-themes", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useTheme: () => ({
    resolvedTheme: "light",
    setTheme: setThemeMock,
  }),
}))

import { AdminShell } from "@workspace/ui/blocks/admin-shell"

function stubMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

describe("AdminShell", () => {
  beforeEach(() => {
    setThemeMock.mockClear()
    stubMatchMedia()
  })

  it("renders brand, nav items with active state, user menu actions, and triggers sign out", async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()

    render(
      <AdminShell
        brand={<span>SP Racing</span>}
        navItems={[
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
            label: "Negocio",
            href: "/admin/negocio",
            icon: <Store aria-hidden="true" />,
          },
        ]}
        userDisplayName="Juan Pérez"
        userSubtitle="Mecánico"
        siteHref="/"
        currentPath="/admin/vehiculos/123"
        onSignOut={onSignOut}
      >
        <div>Contenido</div>
      </AdminShell>
    )

    expect(screen.getAllByText("SP Racing").length).toBeGreaterThan(0)
    expect(screen.getByText("Juan Pérez")).toBeInTheDocument()
    expect(screen.getByText("Mecánico")).toBeInTheDocument()
    expect(screen.getByText("Contenido")).toBeInTheDocument()

    const inicioLink = screen.getByRole("link", { name: "Inicio" })
    const vehiculosLink = screen.getByRole("link", { name: "Vehículos" })
    const accountLink = screen.getByRole("link", { name: "Mi cuenta" })
    const siteLink = screen.getByRole("link", { name: "Ver sitio" })

    expect(inicioLink).not.toHaveAttribute("data-active")
    expect(vehiculosLink).toHaveAttribute("data-active", "")
    expect(accountLink).toHaveAttribute("href", "/admin/cuenta")
    expect(siteLink).toHaveAttribute("href", "/")
    expect(siteLink).toHaveAttribute("target", "_blank")

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }))
    expect(onSignOut).toHaveBeenCalledTimes(1)
  })

  it("opens the mobile user dropdown menu with account, site, and sign-out items", async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()

    render(
      <AdminShell
        brand={<span>El Nuevo Palacio</span>}
        navItems={[
          {
            label: "Negocio",
            href: "/admin/negocio",
            icon: <Store aria-hidden="true" />,
          },
        ]}
        userDisplayName="Ana Gómez"
        siteHref="/"
        currentPath="/admin/negocio"
        onSignOut={onSignOut}
      >
        <div>Panel</div>
      </AdminShell>
    )

    await user.click(screen.getByRole("button", { name: "Menú de usuario" }))

    expect(
      await screen.findByRole("menuitem", { name: "Mi cuenta" })
    ).toHaveAttribute("href", "/admin/cuenta")
    expect(screen.getByRole("menuitem", { name: "Ver sitio" })).toHaveAttribute(
      "href",
      "/"
    )

    await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }))
    expect(onSignOut).toHaveBeenCalledTimes(1)
  })
})
