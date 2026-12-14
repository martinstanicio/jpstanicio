"use client"

import {
  PLATE_VALIDATION_ERROR,
  isValidPlate,
  normalizePlate,
} from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { type FormEvent, useId, useState } from "react"

export type PlateLookupFormProps = {
  variant?: "hero" | "compact"
  label?: string
}

/**
 * Plate lookup form that normalizes and validates Argentine car/pickup plates
 * on submit before navigating to `/historial/<NORMALIZED>`.
 */
export function PlateLookupForm({
  variant = "hero",
  label,
}: PlateLookupFormProps = {}) {
  const router = useRouter()
  const inputId = useId()
  const errorId = useId()
  const [rawPlate, setRawPlate] = useState("")
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = normalizePlate(rawPlate)
    if (!isValidPlate(normalized)) {
      setError(PLATE_VALIDATION_ERROR)
      return
    }
    setError(null)
    router.push(`/historial/${normalized}`)
  }

  const inputElement = (
    <Input
      id={inputId}
      name="plate"
      type="text"
      value={rawPlate}
      onChange={(event) => {
        setRawPlate(event.target.value)
        if (error) {
          setError(null)
        }
      }}
      placeholder={variant === "compact" ? "Ej. ABC123" : "AB123CD"}
      autoCapitalize="characters"
      autoComplete="off"
      spellCheck={false}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className="flex-1"
    />
  )

  if (variant === "compact") {
    return (
      <form onSubmit={handleSubmit} noValidate className="w-full">
        <Field data-invalid={error ? "true" : undefined}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <FieldLabel htmlFor={inputId} className="shrink-0">
              {label ?? "Consultar otra patente:"}
            </FieldLabel>
            <div className="flex flex-1 gap-2">
              {inputElement}
              <Button type="submit">Buscar</Button>
            </div>
          </div>
          {error ? <FieldError id={errorId}>{error}</FieldError> : null}
        </Field>
      </form>
    )
  }

  return (
    <Card size="sm">
      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={error ? "true" : undefined}>
              <FieldLabel htmlFor={inputId}>
                {label ?? "Consultá el historial de tu vehículo"}
              </FieldLabel>

              <div className="flex flex-col gap-2 sm:flex-row">
                {inputElement}
                <Button type="submit">
                  <Search data-icon="inline-start" aria-hidden="true" />
                  <span>Consultar</span>
                </Button>
              </div>

              {error ? <FieldError id={errorId}>{error}</FieldError> : null}
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
