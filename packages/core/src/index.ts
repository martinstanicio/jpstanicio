export {
  AR_TIMEZONE,
  formatDateAR,
  formatKmAR,
  getTodayAR,
  isServiceOverdue,
} from "./dates"
export { publicEnvSchema, type PublicEnv } from "./env"
export {
  type BusinessHourRange,
  type OpenStatusAR,
  buildWhatsAppUrl,
  getOpenStatusAR,
  validateHoursNoOverlap,
} from "./hours"
export {
  PLATE_TEST_FIXTURES,
  PLATE_VALIDATION_ERROR,
  type PlateFormat,
  type PlateTestFixture,
  formatPlateDisplay,
  getPlateFormat,
  isValidPlate,
  normalizePlate,
} from "./plates"
export {
  type BusinessInfoFormInput,
  type BusinessInfoFormValues,
  type CatalogItemInput,
  type CatalogItemValues,
  type VehicleFormInput,
  type VehicleFormValues,
  type VisitFormInput,
  type VisitFormValues,
  type VisitItemValues,
  businessHourRangeSchema,
  businessInfoFormSchema,
  catalogItemSchema,
  plateSchema,
  vehicleFormSchema,
  visitFormSchema,
  visitItemSchema,
} from "./schemas"
