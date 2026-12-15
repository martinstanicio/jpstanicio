import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { requestOtpActionMock, verifyOtpActionMock } = vi.hoisted(() => ({
  requestOtpActionMock: vi.fn(),
  verifyOtpActionMock: vi.fn(),
}))

vi.mock("../actions", () => ({
  requestOtpAction: requestOtpActionMock,
  verifyOtpAction: verifyOtpActionMock,
}))

import { LoginView } from "../login-view"

describe("LoginView", () => {
  beforeEach(() => {
    requestOtpActionMock.mockReset()
    verifyOtpActionMock.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("renders Step 1, requests OTP, transitions to Step 2, and handles OTP error + Cambiar email", async () => {
    const user = userEvent.setup()
    requestOtpActionMock.mockResolvedValue({ ok: true })
    verifyOtpActionMock.mockResolvedValue({
      ok: false,
      error: "Código incorrecto o vencido",
    })

    render(
      <LoginView
        brandName="SP RACING"
        brandSubtitle="Acceso personal"
        logo={<span>SP</span>}
        nextPath="/admin/vehiculos"
      />
    )

    expect(screen.getByText("SP RACING")).toBeInTheDocument()
    expect(screen.getByText("Acceso personal")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Ingresá a tu cuenta" })
    ).toBeInTheDocument()

    const backLink = screen.getByRole("link", {
      name: "Volver al sitio público",
    })
    expect(backLink).toHaveAttribute("href", "/")

    await user.type(screen.getByLabelText("Email"), "juan@spracing.com.ar")
    await user.click(screen.getByRole("button", { name: "Enviar código" }))

    await waitFor(() => {
      expect(requestOtpActionMock).toHaveBeenCalledWith("juan@spracing.com.ar")
      expect(
        screen.getByRole("heading", { name: "Revisá tu email" })
      ).toBeInTheDocument()
    })

    const otpInput = screen.getByLabelText("Código de verificación")
    fireEvent.change(otpInput, { target: { value: "123456" } })

    await waitFor(
      () => {
        expect(verifyOtpActionMock).toHaveBeenCalledWith(
          "juan@spracing.com.ar",
          "123456",
          "/admin/vehiculos"
        )
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Código incorrecto o vencido"
        )
      },
      { timeout: 5000 }
    )

    await user.click(screen.getByRole("button", { name: "Cambiar email" }))
    expect(
      screen.getByRole("heading", { name: "Ingresá a tu cuenta" })
    ).toBeInTheDocument()
  })

  it("counts down 60 seconds before enabling Reenviar código", async () => {
    vi.useFakeTimers()
    requestOtpActionMock.mockResolvedValue({ ok: true })

    render(<LoginView brandName="El Nuevo Palacio" />)

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "juan@elnuevopalacio.com.ar" },
    })
    await act(async () => {
      fireEvent.submit(
        screen.getByRole("button", { name: "Enviar código" }).closest("form")!
      )
      await Promise.resolve()
    })

    expect(
      screen.getByRole("heading", { name: "Revisá tu email" })
    ).toBeInTheDocument()

    const resendButton = screen.getByRole("button", { name: "Reenviar en 60s" })
    expect(resendButton).toBeDisabled()

    for (let second = 0; second < 60; second += 1) {
      act(() => {
        vi.advanceTimersByTime(1000)
      })
    }

    const activeResendButton = screen.getByRole("button", {
      name: "Reenviar código",
    })
    expect(activeResendButton).toBeEnabled()

    await act(async () => {
      fireEvent.click(activeResendButton)
      await Promise.resolve()
    })

    expect(requestOtpActionMock).toHaveBeenCalledTimes(2)
    expect(
      screen.getByRole("button", { name: "Reenviar en 60s" })
    ).toBeDisabled()
  })
})
