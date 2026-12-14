import { z } from "zod"
import { getTodayAR } from "./dates.js"
import { validateHoursNoOverlap } from "./hours.js"
import {
  PLATE_VALIDATION_ERROR,
  isValidPlate,
  normalizePlate,
} from "./plates.js"

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
const AR_PHONE_REGEX = /^\+?54\d{8,13}$/

function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value)
  if (!match) {
    return false
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const utc = new Date(Date.UTC(year, month - 1, day))
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  )
}

function isValidArPhone(value: string | null | undefined): boolean {
  if (!value) {
    return true
  }
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    return true
  }
  const compact = trimmed.replace(/[\s()-]/g, "")
  return AR_PHONE_REGEX.test(compact)
}

export const plateSchema = z
  .string()
  .trim()
  .transform(normalizePlate)
  .refine(isValidPlate, { message: PLATE_VALIDATION_ERROR })

export const vehicleFormSchema = z
  .object({
    plate: plateSchema,
    makeId: z.string().trim().min(1, "Seleccioná una marca"),
    makeName: z.string().trim().optional(),
    makeOther: z.string().trim().max(100).nullish(),
    model: z
      .string()
      .trim()
      .min(1, "Ingresá el modelo")
      .max(100, "El modelo no puede superar los 100 caracteres"),
    version: z
      .string()
      .trim()
      .max(100, "La versión no puede superar los 100 caracteres")
      .nullish(),
    year: z
      .number({ message: "Ingresá un año válido" })
      .int("Ingresá un año válido")
      .min(1950, "El año debe ser 1950 o posterior"),
    vin: z
      .string()
      .trim()
      .max(32, "El VIN no puede superar los 32 caracteres")
      .nullish(),
    engine: z
      .string()
      .trim()
      .max(60, "El motor no puede superar los 60 caracteres")
      .nullish(),
  })
  .superRefine((data, ctx) => {
    const maxYear = Number(getTodayAR().slice(0, 4)) + 1
    if (data.year > maxYear) {
      ctx.addIssue({
        code: "custom",
        path: ["year"],
        message: `El año no puede superar ${maxYear}`,
      })
    }

    const isOtherMake =
      data.makeName?.trim().toLowerCase() === "otra" ||
      data.makeId.trim().toLowerCase() === "otra"
    if (
      isOtherMake &&
      (!data.makeOther || data.makeOther.trim().length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["makeOther"],
        message: "Ingresá la marca del vehículo",
      })
    }
  })

export type VehicleFormInput = z.input<typeof vehicleFormSchema>
export type VehicleFormValues = z.output<typeof vehicleFormSchema>

export const visitItemSchema = z.object({
  categoryId: z.string().trim().min(1, "Seleccioná una categoría"),
  description: z
    .string()
    .trim()
    .max(1000, "La descripción no puede superar los 1000 caracteres")
    .nullish(),
  parts: z
    .string()
    .trim()
    .max(1000, "Los repuestos no pueden superar los 1000 caracteres")
    .nullish(),
})

const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoCalendarDate, { message: "Ingresá una fecha válida" })

export const visitFormSchema = z
  .object({
    visitDate: isoDateSchema,
    odometerKm: z
      .number({ message: "Ingresá el kilometraje" })
      .int("El kilometraje debe ser un número entero")
      .min(0, "El kilometraje debe ser mayor o igual a 0"),
    items: z
      .array(visitItemSchema)
      .min(1, "Agregá al menos un trabajo realizado"),
    mechanicIds: z
      .array(z.string().trim().min(1))
      .min(1, "Seleccioná al menos un mecánico"),
    nextServiceKm: z
      .number({ message: "Ingresá un kilometraje válido" })
      .int("El kilometraje debe ser un número entero")
      .min(0, "El kilometraje debe ser mayor o igual a 0")
      .nullish(),
    nextServiceDate: z.union([isoDateSchema, z.literal("")]).nullish(),
    internalNote: z
      .string()
      .trim()
      .max(2000, "La nota interna no puede superar los 2000 caracteres")
      .nullish(),
  })
  .superRefine((data, ctx) => {
    const todayAR = getTodayAR()
    if (data.visitDate > todayAR) {
      ctx.addIssue({
        code: "custom",
        path: ["visitDate"],
        message: "La fecha de la visita no puede ser futura",
      })
    }

    if (
      data.nextServiceKm !== null &&
      data.nextServiceKm !== undefined &&
      data.nextServiceKm <= data.odometerKm
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["nextServiceKm"],
        message: "El próximo service debe ser mayor al kilometraje actual",
      })
    }

    const nextDate = data.nextServiceDate?.trim()
    if (nextDate && nextDate <= data.visitDate) {
      ctx.addIssue({
        code: "custom",
        path: ["nextServiceDate"],
        message:
          "La fecha del próximo service debe ser posterior a la fecha de la visita",
      })
    }
  })

export type VisitItemValues = z.output<typeof visitItemSchema>
export type VisitFormInput = z.input<typeof visitFormSchema>
export type VisitFormValues = z.output<typeof visitFormSchema>

export const businessHourRangeSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  opensAt: z
    .string()
    .trim()
    .regex(TIME_REGEX, "Formato de horario inválido (usá HH:MM)"),
  closesAt: z
    .string()
    .trim()
    .regex(TIME_REGEX, "Formato de horario inválido (usá HH:MM)"),
})

export const businessInfoFormSchema = z
  .object({
    address: z.string().trim().max(300).nullish(),
    placeId: z.string().trim().max(200).nullish(),
    lat: z.number().min(-90).max(90).nullish(),
    lng: z.number().min(-180).max(180).nullish(),
    phone: z.string().trim().nullish().refine(isValidArPhone, {
      message: "Ingresá un teléfono argentino válido (p. ej. +54 11 ...)",
    }),
    whatsappNumber: z.string().trim().nullish().refine(isValidArPhone, {
      message: "Ingresá un número de WhatsApp argentino válido (+54 9 ...)",
    }),
    whatsappMessage: z.string().trim().max(500).nullish(),
    hours: z.array(businessHourRangeSchema),
  })
  .superRefine((data, ctx) => {
    const overlapError = validateHoursNoOverlap(data.hours)
    if (overlapError) {
      ctx.addIssue({
        code: "custom",
        path: ["hours"],
        message: overlapError,
      })
    }
  })

export type BusinessInfoFormInput = z.input<typeof businessInfoFormSchema>
export type BusinessInfoFormValues = z.output<typeof businessInfoFormSchema>

export const catalogItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Ingresá un nombre")
    .max(80, "El nombre no puede superar los 80 caracteres"),
  sortOrder: z.number().int().min(0).optional(),
})

export type CatalogItemInput = z.input<typeof catalogItemSchema>
export type CatalogItemValues = z.output<typeof catalogItemSchema>
