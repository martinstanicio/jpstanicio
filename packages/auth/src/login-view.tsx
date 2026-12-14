"use client"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@workspace/ui/components/input-otp"
import { Mail } from "lucide-react"
import Link from "next/link"
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react"
import { requestOtpAction, verifyOtpAction } from "./actions"

const RESEND_COOLDOWN_SECONDS = 60

export type LoginViewProps = {
  brandName: string
  brandSubtitle?: string
  logo?: ReactNode
  nextPath?: string
  publicHref?: string
}

/**
 * Two-step passwordless email OTP login screen shared across staff portals.
 */
export function LoginView({
  brandName,
  brandSubtitle = "Acceso personal",
  logo,
  nextPath,
  publicHref = "/",
}: LoginViewProps) {
  const emailId = useId()
  const otpId = useId()

  const [step, setStep] = useState<"email" | "otp">("email")
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [resendSeconds, setResendSeconds] = useState(0)
  const [isPending, startTransition] = useTransition()
  const verifyingRef = useRef(false)

  useEffect(() => {
    if (step !== "otp" || resendSeconds <= 0) {
      return
    }

    const timer = window.setTimeout(() => {
      setResendSeconds((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => {
      window.clearTimeout(timer)
    }
  }, [step, resendSeconds])

  function handleRequestOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    startTransition(async () => {
      const result = await requestOtpAction(email)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setOtp("")
      setResendSeconds(RESEND_COOLDOWN_SECONDS)
      setStep("otp")
    })
  }

  function submitOtp(code: string) {
    if (verifyingRef.current || code.length !== 6) {
      return
    }

    verifyingRef.current = true
    setError(null)

    startTransition(async () => {
      try {
        const result = await verifyOtpAction(email, code, nextPath)
        if (result && !result.ok) {
          setError(result.error)
        }
      } finally {
        verifyingRef.current = false
      }
    })
  }

  function handleVerifySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitOtp(otp)
  }

  function handleChangeEmail() {
    setStep("email")
    setOtp("")
    setError(null)
    setResendSeconds(0)
  }

  function handleResendOtp() {
    if (resendSeconds > 0 || isPending) {
      return
    }

    setError(null)
    startTransition(async () => {
      const result = await requestOtpAction(email)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setOtp("")
      setResendSeconds(RESEND_COOLDOWN_SECONDS)
    })
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-between px-4 py-8">
      <div aria-hidden="true" />

      <Card className="w-full max-w-sm">
        <CardHeader className="gap-4">
          <div className="flex items-center gap-3">
            {logo}
            <div className="flex flex-col">
              <strong>{brandName}</strong>
              {brandSubtitle ? (
                <CardDescription>{brandSubtitle}</CardDescription>
              ) : null}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <CardTitle>
              <h1>
                {step === "email" ? "Ingresá a tu cuenta" : "Revisá tu email"}
              </h1>
            </CardTitle>
            <CardDescription>
              {step === "email"
                ? "Te enviamos un código de un solo uso a tu email habilitado. Sin contraseña."
                : `Ingresá el código de 6 dígitos que enviamos a ${email}.`}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          {step === "email" ? (
            <form onSubmit={handleRequestOtp} className="flex flex-col gap-4">
              <Field data-invalid={Boolean(error) || undefined}>
                <FieldLabel htmlFor={emailId}>Email</FieldLabel>
                <InputGroup>
                  <InputGroupAddon align="inline-start">
                    <Mail aria-hidden="true" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id={emailId}
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="juan@spracing.com.ar"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      if (error) {
                        setError(null)
                      }
                    }}
                    disabled={isPending}
                    aria-invalid={Boolean(error) || undefined}
                    required
                  />
                </InputGroup>
                <FieldError>{error}</FieldError>
              </Field>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? "Enviando código..." : "Enviar código"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifySubmit} className="flex flex-col gap-4">
              <Field data-invalid={Boolean(error) || undefined}>
                <FieldLabel htmlFor={otpId}>Código de verificación</FieldLabel>
                <div className="flex justify-center">
                  <InputOTP
                    id={otpId}
                    maxLength={6}
                    pattern="^\d+$"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(value) => {
                      setOtp(value)
                      if (error) {
                        setError(null)
                      }
                    }}
                    onComplete={submitOtp}
                    disabled={isPending}
                    aria-invalid={Boolean(error) || undefined}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <FieldError>{error}</FieldError>
              </Field>

              <Button
                type="submit"
                className="w-full"
                disabled={isPending || otp.length < 6}
              >
                {isPending ? "Ingresando..." : "Ingresar"}
              </Button>

              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleChangeEmail}
                  disabled={isPending}
                >
                  Cambiar email
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResendOtp}
                  disabled={isPending || resendSeconds > 0}
                >
                  {resendSeconds > 0
                    ? `Reenviar en ${resendSeconds}s`
                    : "Reenviar código"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <CardDescription>
        <Link href={publicHref}>Volver al sitio público</Link>
      </CardDescription>
    </main>
  )
}
