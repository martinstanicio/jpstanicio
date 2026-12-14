"use client"

import {
  type BusinessHourRange,
  type BusinessInfoFormInput,
  businessInfoFormSchema,
} from "@workspace/core"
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
import { Switch } from "@workspace/ui/components/switch"
import { Textarea } from "@workspace/ui/components/textarea"
import { Copy, MapPin, Plus, Trash2 } from "lucide-react"
import {
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react"
import { toast } from "sonner"
import { buildGoogleMapsEmbedUrl } from "./location-section"
import type { BusinessInfo } from "./queries"
import type { SaveBusinessInfoResult } from "./save-business-info"
import { WEEKDAY_NAMES_AR, WEEKDAY_ORDER } from "./weekdays"

type ShiftInput = {
  opensAt: string
  closesAt: string
}

type WeeklyHoursMap = Record<number, ShiftInput[]>

type PlaceSuggestionItem = {
  id: string
  label: string
  toPlace: () => {
    fetchFields: (options: { fields: string[] }) => Promise<{
      place: {
        id?: string
        formattedAddress?: string
        location?: { lat: () => number; lng: () => number }
      }
    }>
  }
}

type PlacesLibrary = {
  AutocompleteSessionToken: new () => unknown
  AutocompleteSuggestion?: {
    fetchAutocompleteSuggestions: (request: {
      input: string
      sessionToken?: unknown
      includedRegionCodes?: string[]
      language?: string
    }) => Promise<{
      suggestions?: Array<{
        placePrediction?: {
          placeId?: string
          text?: { text?: string }
          toPlace: PlaceSuggestionItem["toPlace"]
        }
      }>
    }>
  }
}

type GoogleMapsWindow = Window & {
  google?: {
    maps?: {
      importLibrary?: (name: string) => Promise<unknown>
    }
  }
}

const WORKDAYS = [2, 3, 4, 5] as const

const DEFAULT_SHIFT: ShiftInput = { opensAt: "08:30", closesAt: "12:30" }
const DEFAULT_AFTERNOON_SHIFT: ShiftInput = {
  opensAt: "14:00",
  closesAt: "18:30",
}

let googleMapsScriptPromise: Promise<void> | null = null

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve()
  }

  const mapsWindow = window as GoogleMapsWindow
  if (mapsWindow.google?.maps?.importLibrary) {
    return Promise.resolve()
  }

  if (googleMapsScriptPromise) {
    return googleMapsScriptPromise
  }

  googleMapsScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-google-maps-sdk="true"]'
    )
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true })
      existing.addEventListener(
        "error",
        () => reject(new Error("Google Maps SDK failed to load")),
        { once: true }
      )
      return
    }

    const script = document.createElement("script")
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&language=es-419&region=AR&loading=async`
    script.async = true
    script.defer = true
    script.dataset.googleMapsSdk = "true"
    script.addEventListener("load", () => resolve(), { once: true })
    script.addEventListener(
      "error",
      () => reject(new Error("Google Maps SDK failed to load")),
      { once: true }
    )
    document.head.appendChild(script)
  })

  return googleMapsScriptPromise
}

function buildWeeklyHoursMap(hours: BusinessHourRange[]): WeeklyHoursMap {
  const map: WeeklyHoursMap = {
    0: [],
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
  }

  for (const range of hours) {
    const list = map[range.weekday]
    if (list) {
      list.push({
        opensAt: range.opensAt.slice(0, 5),
        closesAt: range.closesAt.slice(0, 5),
      })
    }
  }

  for (const weekday of WEEKDAY_ORDER) {
    map[weekday]?.sort((a, b) => a.opensAt.localeCompare(b.opensAt))
  }

  return map
}

function flattenWeeklyHours(map: WeeklyHoursMap): BusinessHourRange[] {
  const result: BusinessHourRange[] = []
  for (const weekday of WEEKDAY_ORDER) {
    const shifts = map[weekday] ?? []
    for (const shift of shifts) {
      result.push({
        weekday,
        opensAt: shift.opensAt,
        closesAt: shift.closesAt,
      })
    }
  }
  return result
}

export type BusinessInfoEditorProps = {
  business: BusinessInfo
  onSave: (input: BusinessInfoFormInput) => Promise<SaveBusinessInfoResult>
  mapsApiKey?: string
}

/**
 * Admin editor for a business's address (Google Places Autocomplete restricted to AR
 * with session tokens + live embed preview), phone, WhatsApp, and 7-day split-shift hours.
 */
export function BusinessInfoEditor({
  business,
  onSave,
  mapsApiKey,
}: BusinessInfoEditorProps) {
  const resolvedApiKey =
    mapsApiKey ?? process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

  const addressId = useId()
  const phoneId = useId()
  const whatsappId = useId()
  const whatsappMessageId = useId()

  const [address, setAddress] = useState(business.address ?? "")
  const [placeId, setPlaceId] = useState<string | null>(business.placeId)
  const [lat, setLat] = useState<number | null>(business.lat)
  const [lng, setLng] = useState<number | null>(business.lng)
  const [phone, setPhone] = useState(business.phone ?? "")
  const [whatsappNumber, setWhatsappNumber] = useState(
    business.whatsappNumber ?? ""
  )
  const [whatsappMessage, setWhatsappMessage] = useState(
    business.whatsappMessage ?? ""
  )
  const [weeklyHours, setWeeklyHours] = useState<WeeklyHoursMap>(() =>
    buildWeeklyHoursMap(business.hours)
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isPending, startTransition] = useTransition()

  const [suggestions, setSuggestions] = useState<PlaceSuggestionItem[]>([])
  const placesLibRef = useRef<PlacesLibrary | null>(null)
  const sessionTokenRef = useRef<unknown>(null)
  const suppressAutocompleteRef = useRef(false)

  useEffect(() => {
    const trimmedKey = resolvedApiKey?.trim()
    if (!trimmedKey) {
      return
    }

    let cancelled = false

    async function initPlaces() {
      try {
        await loadGoogleMapsScript(trimmedKey!)
        const mapsWindow = window as GoogleMapsWindow
        const importLibrary = mapsWindow.google?.maps?.importLibrary
        if (!importLibrary || cancelled) {
          return
        }
        const placesLib = (await importLibrary("places")) as PlacesLibrary
        if (cancelled) {
          return
        }
        placesLibRef.current = placesLib
        sessionTokenRef.current = new placesLib.AutocompleteSessionToken()
      } catch {
        // Fallback: address input remains manually editable if Maps SDK fails to load.
      }
    }

    void initPlaces()

    return () => {
      cancelled = true
    }
  }, [resolvedApiKey])

  useEffect(() => {
    if (suppressAutocompleteRef.current) {
      suppressAutocompleteRef.current = false
      return
    }

    const query = address.trim()
    const placesLib = placesLibRef.current
    const fetchSuggestions =
      placesLib?.AutocompleteSuggestion?.fetchAutocompleteSuggestions

    if (!fetchSuggestions || query.length < 3) {
      setSuggestions([])
      return
    }

    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          if (!sessionTokenRef.current && placesLib) {
            sessionTokenRef.current = new placesLib.AutocompleteSessionToken()
          }
          const response = await fetchSuggestions({
            input: query,
            sessionToken: sessionTokenRef.current,
            includedRegionCodes: ["ar"],
            language: "es-419",
          })
          if (cancelled) {
            return
          }
          const items: PlaceSuggestionItem[] = []
          for (const entry of response.suggestions ?? []) {
            const prediction = entry.placePrediction
            const label = prediction?.text?.text?.trim()
            if (prediction && label) {
              items.push({
                id: prediction.placeId ?? label,
                label,
                toPlace: () => prediction.toPlace(),
              })
            }
          }
          setSuggestions(items)
        } catch {
          if (!cancelled) {
            setSuggestions([])
          }
        }
      })()
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [address])

  async function handleSelectSuggestion(item: PlaceSuggestionItem) {
    setSuggestions([])
    suppressAutocompleteRef.current = true

    try {
      const place = item.toPlace()
      const { place: details } = await place.fetchFields({
        fields: ["id", "formattedAddress", "location"],
      })

      setAddress(details.formattedAddress ?? item.label)
      setPlaceId(details.id ?? (item.id || null))
      setLat(details.location ? details.location.lat() : null)
      setLng(details.location ? details.location.lng() : null)
    } catch {
      setAddress(item.label)
    } finally {
      if (placesLibRef.current) {
        sessionTokenRef.current =
          new placesLibRef.current.AutocompleteSessionToken()
      }
    }
  }

  function handleToggleDay(weekday: number, enabled: boolean) {
    setWeeklyHours((prev) => ({
      ...prev,
      [weekday]: enabled ? [{ ...DEFAULT_SHIFT }] : [],
    }))
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next.hours
      return next
    })
  }

  function handleAddShift(weekday: number) {
    setWeeklyHours((prev) => {
      const current = prev[weekday] ?? []
      const nextShift =
        current.length === 0
          ? { ...DEFAULT_SHIFT }
          : { ...DEFAULT_AFTERNOON_SHIFT }
      return {
        ...prev,
        [weekday]: [...current, nextShift],
      }
    })
  }

  function handleUpdateShift(
    weekday: number,
    index: number,
    field: "opensAt" | "closesAt",
    value: string
  ) {
    setWeeklyHours((prev) => {
      const current = prev[weekday] ?? []
      const updated = current.map((shift, idx) =>
        idx === index ? { ...shift, [field]: value } : shift
      )
      return {
        ...prev,
        [weekday]: updated,
      }
    })
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next.hours
      return next
    })
  }

  function handleRemoveShift(weekday: number, index: number) {
    setWeeklyHours((prev) => {
      const current = prev[weekday] ?? []
      return {
        ...prev,
        [weekday]: current.filter((_, idx) => idx !== index),
      }
    })
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next.hours
      return next
    })
  }

  function handleCopyMondayToWorkdays() {
    setWeeklyHours((prev) => {
      const mondayShifts = prev[1] ?? []
      const next: WeeklyHoursMap = { ...prev }
      for (const workday of WORKDAYS) {
        next[workday] = mondayShifts.map((shift) => ({ ...shift }))
      }
      return next
    })
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next.hours
      return next
    })
    toast.info("Horarios del lunes copiados a martes–viernes")
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const payload = {
      address,
      placeId,
      lat,
      lng,
      phone,
      whatsappNumber,
      whatsappMessage,
      hours: flattenWeeklyHours(weeklyHours),
    }

    const parsed = businessInfoFormSchema.safeParse(payload)
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form")
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setFieldErrors(nextErrors)
      toast.error("Revisá los campos marcados antes de guardar.")
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = await onSave(payload)
      if (!result.ok) {
        setFieldErrors({ form: result.error })
        toast.error(result.error)
        return
      }
      toast.success("Datos actualizados")
    })
  }

  const embedPreviewUrl = buildGoogleMapsEmbedUrl(
    { address, placeId, lat, lng },
    resolvedApiKey
  )

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Datos de contacto — {business.name}</CardTitle>
          <CardDescription>
            Esta información se muestra en la página pública y en los datos
            estructurados para buscadores.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <FieldGroup>
            <Field data-invalid={Boolean(fieldErrors.address) || undefined}>
              <FieldLabel htmlFor={addressId}>Dirección</FieldLabel>
              <div className="relative flex flex-col gap-2">
                <Input
                  id={addressId}
                  name="address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="Buscá la dirección en Argentina..."
                  value={address}
                  onChange={(event) => {
                    setAddress(event.target.value)
                    setPlaceId(null)
                    setLat(null)
                    setLng(null)
                  }}
                  disabled={isPending}
                />

                {suggestions.length > 0 ? (
                  <div
                    role="listbox"
                    aria-label="Sugerencias de dirección"
                    className="bg-popover flex flex-col gap-1 rounded-md border p-1 shadow-md"
                  >
                    {suggestions.map((item) => (
                      <Button
                        key={item.id}
                        type="button"
                        variant="ghost"
                        role="option"
                        aria-selected={false}
                        className="w-full justify-start"
                        onClick={() => void handleSelectSuggestion(item)}
                      >
                        <MapPin aria-hidden="true" />
                        <span>{item.label}</span>
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>
              <FieldDescription>
                Seleccioná una sugerencia para guardar la ubicación exacta en el
                mapa.
              </FieldDescription>
              <FieldError>{fieldErrors.address}</FieldError>
            </Field>

            {embedPreviewUrl ? (
              <div className="bg-muted overflow-hidden rounded-lg border">
                <iframe
                  title={`Vista previa del mapa de ${business.name}`}
                  src={embedPreviewUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-56 w-full border-0"
                />
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              <Field data-invalid={Boolean(fieldErrors.phone) || undefined}>
                <FieldLabel htmlFor={phoneId}>Teléfono</FieldLabel>
                <Input
                  id={phoneId}
                  name="phone"
                  type="tel"
                  placeholder="+54 11 4855-1234"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  disabled={isPending}
                />
                <FieldError>{fieldErrors.phone}</FieldError>
              </Field>

              <Field
                data-invalid={Boolean(fieldErrors.whatsappNumber) || undefined}
              >
                <FieldLabel htmlFor={whatsappId}>WhatsApp</FieldLabel>
                <Input
                  id={whatsappId}
                  name="whatsappNumber"
                  type="tel"
                  placeholder="+54 9 11 4855-1234"
                  value={whatsappNumber}
                  onChange={(event) => setWhatsappNumber(event.target.value)}
                  disabled={isPending}
                />
                <FieldError>{fieldErrors.whatsappNumber}</FieldError>
              </Field>
            </div>

            <Field
              data-invalid={Boolean(fieldErrors.whatsappMessage) || undefined}
            >
              <FieldLabel htmlFor={whatsappMessageId}>
                Mensaje predeterminado de WhatsApp
              </FieldLabel>
              <Textarea
                id={whatsappMessageId}
                name="whatsappMessage"
                rows={3}
                placeholder="Hola! Quería hacer una consulta."
                value={whatsappMessage}
                onChange={(event) => setWhatsappMessage(event.target.value)}
                disabled={isPending}
              />
              <FieldError>{fieldErrors.whatsappMessage}</FieldError>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>Horarios de atención</CardTitle>
              <CardDescription>
                Podés cargar horarios cortados (mañana y tarde) o dejar días
                cerrados.
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyMondayToWorkdays}
              disabled={isPending}
            >
              <Copy aria-hidden="true" />
              <span>Copiar lunes a todos los días hábiles</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col gap-4">
            {fieldErrors.hours ? (
              <FieldError>{fieldErrors.hours}</FieldError>
            ) : null}

            {WEEKDAY_ORDER.map((weekday, dayIdx) => {
              const dayName = WEEKDAY_NAMES_AR[weekday] ?? ""
              const shifts = weeklyHours[weekday] ?? []
              const isOpen = shifts.length > 0

              return (
                <div key={weekday} className="flex flex-col gap-3">
                  {dayIdx > 0 ? <Separator /> : null}

                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="flex items-center gap-3 pt-1">
                      <Switch
                        checked={isOpen}
                        onCheckedChange={(checked) =>
                          handleToggleDay(weekday, checked)
                        }
                        aria-label={`${dayName} abierto`}
                        disabled={isPending}
                      />
                      <span className="w-24">{dayName}</span>
                      <span>{isOpen ? "Abierto" : "Cerrado"}</span>
                    </div>

                    {isOpen ? (
                      <div className="flex flex-1 flex-col gap-2 md:items-end">
                        {shifts.map((shift, shiftIdx) => (
                          <div
                            key={`${weekday}-${shiftIdx}`}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <Input
                              type="time"
                              value={shift.opensAt}
                              onChange={(event) =>
                                handleUpdateShift(
                                  weekday,
                                  shiftIdx,
                                  "opensAt",
                                  event.target.value
                                )
                              }
                              aria-label={`Apertura ${dayName} franja ${shiftIdx + 1}`}
                              className="w-32"
                              disabled={isPending}
                            />
                            <span>a</span>
                            <Input
                              type="time"
                              value={shift.closesAt}
                              onChange={(event) =>
                                handleUpdateShift(
                                  weekday,
                                  shiftIdx,
                                  "closesAt",
                                  event.target.value
                                )
                              }
                              aria-label={`Cierre ${dayName} franja ${shiftIdx + 1}`}
                              className="w-32"
                              disabled={isPending}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                handleRemoveShift(weekday, shiftIdx)
                              }
                              aria-label={`Eliminar franja ${shiftIdx + 1} de ${dayName}`}
                              disabled={isPending}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        ))}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleAddShift(weekday)}
                          disabled={isPending}
                        >
                          <Plus aria-hidden="true" />
                          <span>Agregar franja</span>
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            })}

            {fieldErrors.form ? (
              <FieldError>{fieldErrors.form}</FieldError>
            ) : null}

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
