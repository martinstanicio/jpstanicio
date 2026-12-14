import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const setThemeMock = vi.fn()
let currentTheme = "light"

vi.mock("next-themes", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useTheme: () => ({
    resolvedTheme: currentTheme,
    setTheme: setThemeMock,
  }),
}))

import { ThemeProvider } from "@workspace/ui/components/theme-provider"
import { ThemeToggle } from "@workspace/ui/components/theme-toggle"

describe("ThemeToggle", () => {
  beforeEach(() => {
    currentTheme = "light"
    setThemeMock.mockClear()
  })

  it("toggles from light to dark on click", async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    )

    const button = screen.getByRole("button", {
      name: "Cambiar a modo oscuro",
    })
    await user.click(button)

    expect(setThemeMock).toHaveBeenCalledWith("dark")
  })

  it("toggles from dark to light on click", async () => {
    currentTheme = "dark"
    const user = userEvent.setup()
    render(<ThemeToggle />)

    const button = screen.getByRole("button", {
      name: "Cambiar a modo claro",
    })
    await user.click(button)

    expect(setThemeMock).toHaveBeenCalledWith("light")
  })
})
