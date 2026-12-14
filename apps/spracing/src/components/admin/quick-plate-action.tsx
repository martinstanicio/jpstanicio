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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Plus, Search } from "lucide-react"
import { type FormEvent, useId, useState, useTransition } from "react"
import { resolvePlateAction } from "@/app/admin/actions"

/**
 * Quick license-plate lookup and visit entry bar at the top of `/admin`.
 * Redirects to `/admin/visitas/nueva?patente=<P>` for known vehicles or
 * `/admin/vehiculos/nuevo?patente=<P>` for new ones.
 */
export function QuickPlateAction() {
  const inputId = useId()
  const errorId = useId()
  const [rawPlate, setRawPlate] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = normalizePlate(rawPlate)
    if (!isValidPlate(normalized)) {
      setError(PLATE_VALIDATION_ERROR)
      return
    }

    setError(null)
    startTransition(async () => {
      const result = await resolvePlateAction(normalized)
      if (result && !result.ok) {
        setError(result.error)
      }
    })
  }

  return (
    <Card size="sm">
      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={Boolean(error) || undefined}>
              <FieldLabel htmlFor={inputId} className="sr-only">
                Patente del vehículo
              </FieldLabel>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <InputGroup className="flex-1">
                  <InputGroupAddon align="inline-start">
                    <Search aria-hidden="true" />
                  </InputGroupAddon>
                  <InputGroupInput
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
                    placeholder="Ingresá una patente (ej. AB123CD o ABC123)"
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={isPending}
                    aria-invalid={Boolean(error) || undefined}
                    aria-describedby={error ? errorId : undefined}
                  />
                </InputGroup>

                <Button type="submit" disabled={isPending}>
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  <span>
                    {isPending ? "Verificando..." : "Registrar visita"}
                  </span>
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
