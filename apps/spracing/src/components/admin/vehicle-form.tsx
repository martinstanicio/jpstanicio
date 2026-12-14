"use client"

import {
  formatPlateDisplay,
  getTodayAR,
  vehicleFormSchema,
} from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { AlertCircle, AlertTriangle, ArrowRight, Save } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type FormEvent, useId, useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import {
  type VehicleActionError,
  createVehicleAction,
  updateVehicleAction,
} from "@/app/admin/vehiculos/actions"
import {
  type VehicleFormInitialData,
  type VehicleMakeOption,
  hasPlateChanged,
  isOtherVehicleMake,
} from "@/lib/vehicles"

export type VehicleFormProps = {
  mode: "create" | "edit"
  makes: VehicleMakeOption[]
  initialPlate?: string
  initialVehicle?: VehicleFormInitialData
}

/**
 * Create/edit vehicle form with dynamic `Otra` brand input and edit-mode
 * public-link break warning when changing a vehicle's license plate.
 */
export function VehicleForm({
  mode,
  makes,
  initialPlate,
  initialVehicle,
}: VehicleFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const plateId = useId()
  const makeTriggerId = useId()
  const makeOtherId = useId()
  const modelId = useId()
  const versionId = useId()
  const yearId = useId()
  const vinId = useId()
  const engineId = useId()

  const [plate, setPlate] = useState(
    initialVehicle?.plate ?? initialPlate ?? ""
  )
  const [makeId, setMakeId] = useState(initialVehicle?.makeId ?? "")
  const [makeOther, setMakeOther] = useState(initialVehicle?.makeOther ?? "")
  const [model, setModel] = useState(initialVehicle?.model ?? "")
  const [version, setVersion] = useState(initialVehicle?.version ?? "")
  const [year, setYear] = useState(
    initialVehicle ? String(initialVehicle.year) : ""
  )
  const [vin, setVin] = useState(initialVehicle?.vin ?? "")
  const [engine, setEngine] = useState(initialVehicle?.engine ?? "")

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<VehicleActionError | null>(null)

  const selectedMake = useMemo(
    () => makes.find((item) => item.id === makeId) ?? null,
    [makes, makeId]
  )

  const isOtherSelected = selectedMake
    ? isOtherVehicleMake(selectedMake)
    : false

  const selectItems = useMemo(
    () =>
      makes.map((make) => ({
        value: make.id,
        label: make.archived_at ? `${make.name} (Archivada)` : make.name,
      })),
    [makes]
  )

  const isNewVehicleFromLookup =
    mode === "create" && Boolean(initialPlate?.trim())

  const showPlateChangeWarning =
    mode === "edit" &&
    Boolean(initialVehicle) &&
    hasPlateChanged(initialVehicle?.plate ?? "", plate)

  const maxYear = Number(getTodayAR().slice(0, 4)) + 1

  const cancelHref =
    mode === "edit" && initialVehicle
      ? `/admin/vehiculos/${encodeURIComponent(initialVehicle.plate)}`
      : "/admin/vehiculos"

  function clearFieldError(field: string) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (formError) {
      setFormError(null)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsedYear = year.trim() === "" ? Number.NaN : Number(year.trim())
    const payload = {
      plate,
      makeId,
      makeName: selectedMake?.name,
      makeOther: isOtherSelected ? makeOther : null,
      model,
      version: version || null,
      year: parsedYear,
      vin: vin || null,
      engine: engine || null,
    }

    const parsed = vehicleFormSchema.safeParse(payload)
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === "string" && !nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setFieldErrors(nextErrors)
      setFormError(null)
      return
    }

    setFieldErrors({})
    setFormError(null)

    startTransition(async () => {
      const result =
        mode === "edit" && initialVehicle
          ? await updateVehicleAction(initialVehicle.id, payload)
          : await createVehicleAction(payload)

      if (!result.ok) {
        if ("fieldErrors" in result && result.fieldErrors) {
          setFieldErrors(result.fieldErrors)
        }
        setFormError(result)
        return
      }

      toast.success(
        mode === "create"
          ? "Vehículo registrado correctamente."
          : "Vehículo actualizado correctamente."
      )
      const nextHref = isNewVehicleFromLookup
        ? `/admin/visitas/nueva?patente=${encodeURIComponent(result.plate)}`
        : `/admin/vehiculos/${encodeURIComponent(result.plate)}`
      router.push(nextHref)
      router.refresh()
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === "create"
            ? "Datos del vehículo"
            : "Editar datos del vehículo"}
        </CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            {formError ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>
                  {formError.code === "DUPLICATE_PLATE"
                    ? "Patente ya registrada"
                    : "No se pudo guardar"}
                </AlertTitle>
                <AlertDescription>
                  <span>{formError.error}</span>
                  {formError.code === "DUPLICATE_PLATE" ? (
                    <Link
                      href={formError.existingVehicleHref}
                      className="text-foreground inline-flex items-center gap-1 font-medium underline underline-offset-4"
                    >
                      <span>
                        Ir al vehículo{" "}
                        {formatPlateDisplay(formError.conflictPlate)}
                      </span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field data-invalid={Boolean(fieldErrors.plate) || undefined}>
                <FieldLabel htmlFor={plateId}>Patente</FieldLabel>
                <Input
                  id={plateId}
                  name="plate"
                  type="text"
                  value={plate}
                  onChange={(event) => {
                    setPlate(event.target.value)
                    clearFieldError("plate")
                  }}
                  placeholder="AB123CD o ABC123"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.plate) || undefined}
                />
                <FieldDescription>
                  Formato argentino Mercosur (AB123CD) o clásico (ABC123).
                </FieldDescription>
                {fieldErrors.plate ? (
                  <FieldError>{fieldErrors.plate}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={Boolean(fieldErrors.year) || undefined}>
                <FieldLabel htmlFor={yearId}>Año</FieldLabel>
                <Input
                  id={yearId}
                  name="year"
                  type="number"
                  inputMode="numeric"
                  min={1950}
                  max={maxYear}
                  value={year}
                  onChange={(event) => {
                    setYear(event.target.value)
                    clearFieldError("year")
                  }}
                  placeholder="2017"
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.year) || undefined}
                />
                {fieldErrors.year ? (
                  <FieldError>{fieldErrors.year}</FieldError>
                ) : null}
              </Field>
            </div>

            {showPlateChangeWarning && initialVehicle ? (
              <Alert variant="warning">
                <AlertTriangle aria-hidden="true" />
                <AlertTitle>Atención al modificar la patente</AlertTitle>
                <AlertDescription>
                  <span>
                    Si cambiás la patente, el enlace público anterior{" "}
                    <span className="font-mono font-medium">
                      /historial/{initialVehicle.plate}
                    </span>{" "}
                    dejará de funcionar.
                  </span>
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field data-invalid={Boolean(fieldErrors.makeId) || undefined}>
                <FieldLabel htmlFor={makeTriggerId}>Marca</FieldLabel>
                <Select
                  items={selectItems}
                  value={makeId || null}
                  onValueChange={(nextValue) => {
                    setMakeId(nextValue ?? "")
                    clearFieldError("makeId")
                    clearFieldError("makeOther")
                  }}
                  disabled={isPending}
                >
                  <SelectTrigger
                    id={makeTriggerId}
                    aria-label="Marca"
                    className="w-full"
                    aria-invalid={Boolean(fieldErrors.makeId) || undefined}
                  >
                    <SelectValue placeholder="Seleccioná una marca" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {selectItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {fieldErrors.makeId ? (
                  <FieldError>{fieldErrors.makeId}</FieldError>
                ) : null}
              </Field>

              {isOtherSelected ? (
                <Field
                  data-invalid={Boolean(fieldErrors.makeOther) || undefined}
                >
                  <FieldLabel htmlFor={makeOtherId}>
                    Especificar marca
                  </FieldLabel>
                  <Input
                    id={makeOtherId}
                    name="makeOther"
                    type="text"
                    value={makeOther}
                    onChange={(event) => {
                      setMakeOther(event.target.value)
                      clearFieldError("makeOther")
                    }}
                    placeholder="Ej. Alfa Romeo"
                    disabled={isPending}
                    aria-invalid={Boolean(fieldErrors.makeOther) || undefined}
                  />
                  {fieldErrors.makeOther ? (
                    <FieldError>{fieldErrors.makeOther}</FieldError>
                  ) : null}
                </Field>
              ) : null}

              <Field data-invalid={Boolean(fieldErrors.model) || undefined}>
                <FieldLabel htmlFor={modelId}>Modelo</FieldLabel>
                <Input
                  id={modelId}
                  name="model"
                  type="text"
                  value={model}
                  onChange={(event) => {
                    setModel(event.target.value)
                    clearFieldError("model")
                  }}
                  placeholder="Ej. Gol Trend"
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.model) || undefined}
                />
                {fieldErrors.model ? (
                  <FieldError>{fieldErrors.model}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={Boolean(fieldErrors.version) || undefined}>
                <FieldLabel htmlFor={versionId}>Versión (opcional)</FieldLabel>
                <Input
                  id={versionId}
                  name="version"
                  type="text"
                  value={version}
                  onChange={(event) => {
                    setVersion(event.target.value)
                    clearFieldError("version")
                  }}
                  placeholder="Ej. 1.6 Trendline"
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.version) || undefined}
                />
                {fieldErrors.version ? (
                  <FieldError>{fieldErrors.version}</FieldError>
                ) : null}
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field data-invalid={Boolean(fieldErrors.vin) || undefined}>
                <FieldLabel htmlFor={vinId}>VIN / Chasis (opcional)</FieldLabel>
                <Input
                  id={vinId}
                  name="vin"
                  type="text"
                  value={vin}
                  onChange={(event) => {
                    setVin(event.target.value)
                    clearFieldError("vin")
                  }}
                  placeholder="Ej. 9BWAB45U..."
                  autoCapitalize="characters"
                  spellCheck={false}
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.vin) || undefined}
                />
                {fieldErrors.vin ? (
                  <FieldError>{fieldErrors.vin}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={Boolean(fieldErrors.engine) || undefined}>
                <FieldLabel htmlFor={engineId}>Motor (opcional)</FieldLabel>
                <Input
                  id={engineId}
                  name="engine"
                  type="text"
                  value={engine}
                  onChange={(event) => {
                    setEngine(event.target.value)
                    clearFieldError("engine")
                  }}
                  placeholder="Ej. 1.6 MSI 16V"
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.engine) || undefined}
                />
                {fieldErrors.engine ? (
                  <FieldError>{fieldErrors.engine}</FieldError>
                ) : null}
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-6">
              <Link
                href={cancelHref}
                className={buttonVariants({ variant: "outline" })}
              >
                Cancelar
              </Link>
              <Button type="submit" disabled={isPending}>
                <Save data-icon="inline-start" aria-hidden="true" />
                <span>
                  {isPending
                    ? "Guardando..."
                    : isNewVehicleFromLookup
                      ? "Guardar y registrar visita"
                      : mode === "create"
                        ? "Registrar vehículo"
                        : "Guardar cambios"}
                </span>
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
