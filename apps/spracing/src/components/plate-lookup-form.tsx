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

/**
 * Hero plate lookup form that normalizes and validates Argentine car/pickup
 * plates on submit before navigating to `/historial/<NORMALIZED>`.
 */
export function PlateLookupForm() {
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

  return (
    <Card size="sm">
      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={error ? "true" : undefined}>
              <FieldLabel htmlFor={inputId}>
                Consultá el historial de tu vehículo
              </FieldLabel>

              <div className="flex flex-col gap-2 sm:flex-row">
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
                  placeholder="AB123CD"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  className="flex-1"
                />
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
