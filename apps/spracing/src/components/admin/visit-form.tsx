"use client"

import { formatKmAR, getTodayAR, visitFormSchema } from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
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
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { LicensePlateBadge } from "@workspace/ui/components/license-plate-badge"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import { AlertCircle, AlertTriangle, Check, Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import {
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"
import { toast } from "sonner"
import {
  type VisitActionError,
  createVisitAction,
  updateVisitAction,
} from "@/app/admin/visitas/actions"
import { formatVehicleTitle } from "@/lib/vehicles"
import {
  type MechanicOption,
  type VisitFormInitialData,
  type VisitVehicleContext,
  type WorkCategoryOption,
  shouldWarnLowerOdometer,
} from "@/lib/visits"

type VisitDraftItem = {
  key: string
  categoryId: string
  description: string
  parts: string
}

export type VisitFormProps = {
  mode: "create" | "edit"
  vehicle: VisitVehicleContext
  categories: WorkCategoryOption[]
  mechanics: MechanicOption[]
  currentUserId: string
  initialVisit?: VisitFormInitialData
}

const numberFormatterAR = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 0,
})

function buildDefaultMechanicIds(
  mode: "create" | "edit",
  mechanics: MechanicOption[],
  currentUserId: string,
  initialVisit?: VisitFormInitialData
): string[] {
  if (mode === "edit" && initialVisit) {
    return initialVisit.mechanicIds
  }
  if (mechanics.some((mechanic) => mechanic.id === currentUserId)) {
    return [currentUserId]
  }
  if (mechanics.length === 1 && mechanics[0]) {
    return [mechanics[0].id]
  }
  return []
}

function buildInitialItems(
  initialVisit?: VisitFormInitialData
): VisitDraftItem[] {
  if (initialVisit && initialVisit.items.length > 0) {
    return initialVisit.items.map((item, index) => ({
      key: item.id ?? `item-${index}`,
      categoryId: item.categoryId,
      description: item.description ?? "",
      parts: item.parts ?? "",
    }))
  }

  return [
    {
      key: "item-0",
      categoryId: "",
      description: "",
      parts: "",
    },
  ]
}

/**
 * Create/edit visit form matching the SP Racing visual reference with
 * repeatable work-item cards, mechanic chips, non-blocking lower-odometer
 * warning, and unsaved-changes confirmation guard.
 */
export function VisitForm({
  mode,
  vehicle,
  categories,
  mechanics,
  currentUserId,
  initialVisit,
}: VisitFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const nextItemCounter = useRef(1)
  const skipUnloadGuardRef = useRef(false)

  const formUid = useId()
  const visitDateId = `${formUid}-visit-date`
  const odometerKmId = `${formUid}-odometer-km`
  const nextServiceKmId = `${formUid}-next-service-km`
  const nextServiceDateId = `${formUid}-next-service-date`
  const internalNoteId = `${formUid}-internal-note`

  const todayAR = getTodayAR()
  const initialDate = initialVisit?.visitDate ?? todayAR
  const initialOdometer =
    initialVisit !== undefined ? String(initialVisit.odometerKm) : ""
  const initialItemsSnapshot = useMemo(
    () => buildInitialItems(initialVisit),
    [initialVisit]
  )
  const initialMechanicIds = useMemo(
    () => buildDefaultMechanicIds(mode, mechanics, currentUserId, initialVisit),
    [mode, mechanics, currentUserId, initialVisit]
  )
  const initialNextServiceKm =
    initialVisit?.nextServiceKm !== null &&
    initialVisit?.nextServiceKm !== undefined
      ? String(initialVisit.nextServiceKm)
      : ""
  const initialNextServiceDate = initialVisit?.nextServiceDate ?? ""
  const initialInternalNote = initialVisit?.internalNote ?? ""

  const [visitDate, setVisitDate] = useState(initialDate)
  const [odometerKm, setOdometerKm] = useState(initialOdometer)
  const [items, setItems] = useState<VisitDraftItem[]>(initialItemsSnapshot)
  const [mechanicIds, setMechanicIds] = useState<string[]>(initialMechanicIds)
  const [nextServiceKm, setNextServiceKm] = useState(initialNextServiceKm)
  const [nextServiceDate, setNextServiceDate] = useState(initialNextServiceDate)
  const [internalNote, setInternalNote] = useState(initialInternalNote)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<VisitActionError | null>(null)

  const categorySelectItems = useMemo(
    () =>
      categories.map((category) => ({
        value: category.id,
        label: category.archived_at
          ? `${category.name} (Archivada)`
          : category.name,
      })),
    [categories]
  )

  const parsedOdometerKm =
    odometerKm.trim() === "" ? Number.NaN : Number(odometerKm.trim())
  const showLowerOdometerWarning = shouldWarnLowerOdometer(
    parsedOdometerKm,
    vehicle.lastOdometerKm
  )

  const isDirty = useMemo(() => {
    if (
      visitDate !== initialDate ||
      odometerKm !== initialOdometer ||
      nextServiceKm !== initialNextServiceKm ||
      nextServiceDate !== initialNextServiceDate ||
      internalNote !== initialInternalNote
    ) {
      return true
    }

    if (mechanicIds.length !== initialMechanicIds.length) {
      return true
    }
    const sortedCurrentMechanics = [...mechanicIds].sort()
    const sortedInitialMechanics = [...initialMechanicIds].sort()
    if (
      sortedCurrentMechanics.some(
        (id, index) => id !== sortedInitialMechanics[index]
      )
    ) {
      return true
    }

    if (items.length !== initialItemsSnapshot.length) {
      return true
    }
    return items.some((item, index) => {
      const initial = initialItemsSnapshot[index]
      if (!initial) {
        return true
      }
      return (
        item.categoryId !== initial.categoryId ||
        item.description !== initial.description ||
        item.parts !== initial.parts
      )
    })
  }, [
    visitDate,
    initialDate,
    odometerKm,
    initialOdometer,
    nextServiceKm,
    initialNextServiceKm,
    nextServiceDate,
    initialNextServiceDate,
    internalNote,
    initialInternalNote,
    mechanicIds,
    initialMechanicIds,
    items,
    initialItemsSnapshot,
  ])

  useEffect(() => {
    if (!isDirty) {
      return
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (skipUnloadGuardRef.current) {
        return
      }
      event.preventDefault()
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload)
    }
  }, [isDirty])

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

  function handleAddItem() {
    const suffix = nextItemCounter.current
    nextItemCounter.current += 1
    setItems((prev) => [
      ...prev,
      {
        key: `item-new-${suffix}`,
        categoryId: "",
        description: "",
        parts: "",
      },
    ])
    clearFieldError("items")
  }

  function handleRemoveItem(index: number) {
    if (items.length <= 1) {
      return
    }
    setItems((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
    setFieldErrors((prev) => {
      const next: Record<string, string> = {}
      for (const [key, value] of Object.entries(prev)) {
        if (!key.startsWith("items.")) {
          next[key] = value
        }
      }
      return next
    })
  }

  function handleItemChange(
    index: number,
    field: "categoryId" | "description" | "parts",
    value: string
  ) {
    setItems((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    )
    clearFieldError(`items.${index}.${field}`)
    clearFieldError("items")
  }

  function toggleMechanic(profileId: string) {
    setMechanicIds((prev) =>
      prev.includes(profileId)
        ? prev.filter((id) => id !== profileId)
        : [...prev, profileId]
    )
    clearFieldError("mechanicIds")
  }

  function handleCancel() {
    if (
      isDirty &&
      !window.confirm(
        "Tenés cambios sin guardar. ¿Querés salir de todas formas?"
      )
    ) {
      return
    }

    skipUnloadGuardRef.current = true
    const cancelHref =
      mode === "edit" && initialVisit
        ? `/admin/visitas/${encodeURIComponent(initialVisit.id)}`
        : `/admin/vehiculos/${encodeURIComponent(vehicle.plate)}`
    router.push(cancelHref)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsedNextKm =
      nextServiceKm.trim() === "" ? null : Number(nextServiceKm.trim())

    const payload = {
      visitDate,
      odometerKm: parsedOdometerKm,
      items: items.map((item) => ({
        categoryId: item.categoryId,
        description: item.description || null,
        parts: item.parts || null,
      })),
      mechanicIds,
      nextServiceKm: parsedNextKm,
      nextServiceDate: nextServiceDate || null,
      internalNote: internalNote || null,
    }

    const parsed = visitFormSchema.safeParse(payload)
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        if (issue.path.length === 0) {
          continue
        }
        const key = issue.path.map((segment) => String(segment)).join(".")
        if (!nextErrors[key]) {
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
        mode === "edit" && initialVisit
          ? await updateVisitAction(initialVisit.id, payload)
          : await createVisitAction(vehicle.id, payload)

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors)
        }
        setFormError(result)
        return
      }

      const publicUrl = `/historial/${encodeURIComponent(result.plate)}`
      toast.success(
        mode === "create" ? "Visita registrada" : "Visita actualizada",
        {
          action: {
            label: "Ver página pública",
            onClick: () => {
              window.open(publicUrl, "_blank", "noopener,noreferrer")
            },
          },
        }
      )

      skipUnloadGuardRef.current = true
      router.push(`/admin/vehiculos/${encodeURIComponent(result.plate)}`)
      router.refresh()
    })
  }

  const vehicleTitle = formatVehicleTitle({
    make: vehicle.makeName,
    model: vehicle.model,
    version: vehicle.version,
    year: vehicle.year,
  })

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <Card size="sm">
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <LicensePlateBadge plate={vehicle.plate} size="md" />
            <div className="flex flex-col gap-0.5">
              <p className="text-foreground text-base font-semibold tracking-tight">
                {vehicleTitle}
              </p>
              <p className="text-muted-foreground font-mono text-xs">
                {vehicle.lastOdometerKm !== null
                  ? `Último km: ${numberFormatterAR.format(vehicle.lastOdometerKm)}`
                  : "Sin visitas previas registradas"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {formError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>No se pudo guardar la visita</AlertTitle>
          <AlertDescription>{formError.error}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Datos de la visita</CardTitle>
        </CardHeader>

        <CardContent>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field data-invalid={Boolean(fieldErrors.visitDate) || undefined}>
                <FieldLabel htmlFor={visitDateId}>Fecha</FieldLabel>
                <Input
                  id={visitDateId}
                  name="visitDate"
                  type="date"
                  max={todayAR}
                  value={visitDate}
                  onChange={(event) => {
                    setVisitDate(event.target.value)
                    clearFieldError("visitDate")
                  }}
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.visitDate) || undefined}
                />
                {fieldErrors.visitDate ? (
                  <FieldError>{fieldErrors.visitDate}</FieldError>
                ) : null}
              </Field>

              <Field
                data-invalid={Boolean(fieldErrors.odometerKm) || undefined}
              >
                <FieldLabel htmlFor={odometerKmId}>Kilometraje</FieldLabel>
                <Input
                  id={odometerKmId}
                  name="odometerKm"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={odometerKm}
                  onChange={(event) => {
                    setOdometerKm(event.target.value)
                    clearFieldError("odometerKm")
                  }}
                  placeholder="85230"
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.odometerKm) || undefined}
                />
                {fieldErrors.odometerKm ? (
                  <FieldError>{fieldErrors.odometerKm}</FieldError>
                ) : null}
              </Field>
            </div>

            {showLowerOdometerWarning && vehicle.lastOdometerKm !== null ? (
              <Alert variant="warning">
                <AlertTriangle aria-hidden="true" />
                <AlertTitle>Kilometraje menor al último registrado</AlertTitle>
                <AlertDescription>
                  El kilometraje ingresado es menor al último registro (
                  {formatKmAR(vehicle.lastOdometerKm)}). Podés guardar la visita
                  igualmente si corresponde a una carga retroactiva o
                  corrección.
                </AlertDescription>
              </Alert>
            ) : null}
          </FieldGroup>
        </CardContent>
      </Card>

      <section
        aria-labelledby={`${formUid}-items-heading`}
        className="flex flex-col gap-4"
      >
        <h2
          id={`${formUid}-items-heading`}
          className="text-foreground text-base font-semibold tracking-tight"
        >
          Trabajos realizados
        </h2>

        {fieldErrors.items ? (
          <FieldError>{fieldErrors.items}</FieldError>
        ) : null}

        <div className="flex flex-col gap-4">
          {items.map((item, index) => {
            const categoryTriggerId = `${formUid}-item-${item.key}-category`
            const descriptionId = `${formUid}-item-${item.key}-description`
            const partsId = `${formUid}-item-${item.key}-parts`
            const categoryError = fieldErrors[`items.${index}.categoryId`]
            const descriptionError = fieldErrors[`items.${index}.description`]
            const partsError = fieldErrors[`items.${index}.parts`]

            return (
              <Card key={item.key}>
                <CardContent>
                  <FieldGroup>
                    <Field data-invalid={Boolean(categoryError) || undefined}>
                      <FieldLabel htmlFor={categoryTriggerId}>
                        Categoría
                      </FieldLabel>
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <Select
                            items={categorySelectItems}
                            value={item.categoryId || null}
                            onValueChange={(nextValue) => {
                              handleItemChange(
                                index,
                                "categoryId",
                                nextValue ?? ""
                              )
                            }}
                            disabled={isPending}
                          >
                            <SelectTrigger
                              id={categoryTriggerId}
                              aria-label={`Categoría del trabajo ${index + 1}`}
                              className="w-full"
                              aria-invalid={Boolean(categoryError) || undefined}
                            >
                              <SelectValue placeholder="Seleccioná una categoría" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {categorySelectItems.map((option) => (
                                  <SelectItem
                                    key={option.value}
                                    value={option.value}
                                  >
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </div>

                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          onClick={() => handleRemoveItem(index)}
                          disabled={isPending || items.length <= 1}
                          aria-label={`Eliminar trabajo ${index + 1}`}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                      {categoryError ? (
                        <FieldError>{categoryError}</FieldError>
                      ) : null}
                    </Field>

                    <Field
                      data-invalid={Boolean(descriptionError) || undefined}
                    >
                      <FieldLabel htmlFor={descriptionId}>
                        Descripción
                      </FieldLabel>
                      <Textarea
                        id={descriptionId}
                        name={`items.${index}.description`}
                        value={item.description}
                        onChange={(event) => {
                          handleItemChange(
                            index,
                            "description",
                            event.target.value
                          )
                        }}
                        placeholder="Ej. Cambio de aceite sintético 5W-40 y reemplazo de filtros de aceite, aire y habitáculo."
                        disabled={isPending}
                        aria-invalid={Boolean(descriptionError) || undefined}
                      />
                      {descriptionError ? (
                        <FieldError>{descriptionError}</FieldError>
                      ) : null}
                    </Field>

                    <Field data-invalid={Boolean(partsError) || undefined}>
                      <FieldLabel htmlFor={partsId}>Repuestos</FieldLabel>
                      <Input
                        id={partsId}
                        name={`items.${index}.parts`}
                        type="text"
                        value={item.parts}
                        onChange={(event) => {
                          handleItemChange(index, "parts", event.target.value)
                        }}
                        placeholder="Ej. Aceite Elaion F50 5W-40, Kit filtros Mann"
                        disabled={isPending}
                        aria-invalid={Boolean(partsError) || undefined}
                      />
                      {partsError ? (
                        <FieldError>{partsError}</FieldError>
                      ) : null}
                    </Field>
                  </FieldGroup>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div>
          <Button
            type="button"
            variant="outline"
            onClick={handleAddItem}
            disabled={isPending}
          >
            <Plus data-icon="inline-start" aria-hidden="true" />
            <span>Agregar trabajo</span>
          </Button>
        </div>
      </section>

      <Card>
        <CardContent>
          <Field data-invalid={Boolean(fieldErrors.mechanicIds) || undefined}>
            <FieldLabel>Mecánicos</FieldLabel>
            <FieldDescription>
              Seleccioná uno o más mecánicos que realizaron la visita.
            </FieldDescription>

            {mechanics.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No hay perfiles de mecánicos disponibles.
              </p>
            ) : (
              <div
                role="group"
                aria-label="Mecánicos asignados"
                className="flex flex-wrap gap-2"
              >
                {mechanics.map((mechanic) => {
                  const selected = mechanicIds.includes(mechanic.id)
                  return (
                    <Button
                      key={mechanic.id}
                      type="button"
                      variant={selected ? "default" : "outline"}
                      size="sm"
                      aria-pressed={selected}
                      disabled={isPending}
                      onClick={() => toggleMechanic(mechanic.id)}
                    >
                      {selected ? (
                        <Check data-icon="inline-start" aria-hidden="true" />
                      ) : null}
                      <span>{mechanic.displayName}</span>
                    </Button>
                  )
                })}
              </div>
            )}

            {fieldErrors.mechanicIds ? (
              <FieldError>{fieldErrors.mechanicIds}</FieldError>
            ) : null}
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <FieldGroup>
            <FieldSet>
              <FieldLegend variant="label">
                Próximo service (opcional)
              </FieldLegend>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <Field
                  data-invalid={Boolean(fieldErrors.nextServiceKm) || undefined}
                >
                  <FieldLabel htmlFor={nextServiceKmId}>Kilometraje</FieldLabel>
                  <Input
                    id={nextServiceKmId}
                    name="nextServiceKm"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={nextServiceKm}
                    onChange={(event) => {
                      setNextServiceKm(event.target.value)
                      clearFieldError("nextServiceKm")
                    }}
                    placeholder="95000"
                    disabled={isPending}
                    aria-invalid={
                      Boolean(fieldErrors.nextServiceKm) || undefined
                    }
                  />
                  {fieldErrors.nextServiceKm ? (
                    <FieldError>{fieldErrors.nextServiceKm}</FieldError>
                  ) : null}
                </Field>

                <Field
                  data-invalid={
                    Boolean(fieldErrors.nextServiceDate) || undefined
                  }
                >
                  <FieldLabel htmlFor={nextServiceDateId}>Fecha</FieldLabel>
                  <Input
                    id={nextServiceDateId}
                    name="nextServiceDate"
                    type="date"
                    value={nextServiceDate}
                    onChange={(event) => {
                      setNextServiceDate(event.target.value)
                      clearFieldError("nextServiceDate")
                    }}
                    disabled={isPending}
                    aria-invalid={
                      Boolean(fieldErrors.nextServiceDate) || undefined
                    }
                  />
                  {fieldErrors.nextServiceDate ? (
                    <FieldError>{fieldErrors.nextServiceDate}</FieldError>
                  ) : null}
                </Field>
              </div>
            </FieldSet>

            <div className="border-t pt-6">
              <Field
                data-invalid={Boolean(fieldErrors.internalNote) || undefined}
              >
                <FieldLabel htmlFor={internalNoteId}>Nota interna</FieldLabel>
                <FieldDescription>
                  Solo visible para el personal · No se muestra al público
                </FieldDescription>
                <Textarea
                  id={internalNoteId}
                  name="internalNote"
                  value={internalNote}
                  onChange={(event) => {
                    setInternalNote(event.target.value)
                    clearFieldError("internalNote")
                  }}
                  placeholder="Ej. Revisar buje de parrilla derecha en el próximo ingreso."
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.internalNote) || undefined}
                />
                {fieldErrors.internalNote ? (
                  <FieldError>{fieldErrors.internalNote}</FieldError>
                ) : null}
              </Field>
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
          disabled={isPending}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending
            ? "Guardando..."
            : mode === "create"
              ? "Guardar visita"
              : "Guardar cambios"}
        </Button>
      </div>
    </form>
  )
}
