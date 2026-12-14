"use client"

import { signOutAction } from "@workspace/auth/actions"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Separator } from "@workspace/ui/components/separator"
import { LogOut } from "lucide-react"
import { type FormEvent, useId, useState, useTransition } from "react"
import { toast } from "sonner"
import { updateDisplayNameAction } from "./actions"

export type AccountSettingsFormProps = {
  displayName: string
  email: string
}

/**
 * Staff account settings form (`/admin/cuenta`) allowing display name updates
 * and sign-out while showing the authenticated email as read-only.
 */
export function AccountSettingsForm({
  displayName: initialDisplayName,
  email,
}: AccountSettingsFormProps) {
  const emailId = useId()
  const displayNameId = useId()

  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaveTransition] = useTransition()
  const [isSigningOut, startSignOutTransition] = useTransition()

  const isBusy = isSaving || isSigningOut

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = displayName.trim()
    if (!trimmed) {
      setError("Ingresá un nombre para mostrar.")
      return
    }

    setError(null)
    startSaveTransition(async () => {
      const result = await updateDisplayNameAction(trimmed)
      if (!result.ok) {
        setError(result.error)
        toast.error(result.error)
        return
      }
      setDisplayName(result.displayName)
      toast.success("Nombre actualizado")
    })
  }

  function handleSignOut() {
    startSignOutTransition(async () => {
      await signOutAction()
    })
  }

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle>Mi cuenta</CardTitle>
        <CardDescription>
          Administrá tu nombre visible en el panel y tu sesión actual.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="flex flex-col gap-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor={emailId}>Email</FieldLabel>
                <Input
                  id={emailId}
                  name="email"
                  type="email"
                  value={email}
                  readOnly
                  disabled
                />
                <FieldDescription>
                  Este es el email con el que ingresás al panel.
                </FieldDescription>
              </Field>

              <Field data-invalid={Boolean(error) || undefined}>
                <FieldLabel htmlFor={displayNameId}>
                  Nombre para mostrar
                </FieldLabel>
                <Input
                  id={displayNameId}
                  name="displayName"
                  type="text"
                  maxLength={80}
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value)
                    if (error) {
                      setError(null)
                    }
                  }}
                  disabled={isBusy}
                  aria-invalid={Boolean(error) || undefined}
                  required
                />
                <FieldError>{error}</FieldError>
              </Field>
            </FieldGroup>

            <div className="flex justify-end">
              <Button type="submit" disabled={isBusy}>
                {isSaving ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          </form>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <CardDescription>
              Cerrá tu sesión en este dispositivo.
            </CardDescription>
            <Button
              type="button"
              variant="outline"
              onClick={handleSignOut}
              disabled={isBusy}
            >
              <LogOut aria-hidden="true" />
              <span>{isSigningOut ? "Saliendo..." : "Cerrar sesión"}</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
