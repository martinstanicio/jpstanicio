const MERCOSUR_PLATE_REGEX = /^[A-Z]{2}[0-9]{3}[A-Z]{2}$/
const OLD_PLATE_REGEX = /^[A-Z]{3}[0-9]{3}$/

export type PlateFormat = "mercosur" | "old"

export type PlateTestFixture = {
  raw: string
  normalized: string
  valid: boolean
  format: PlateFormat | null
  display: string
}

export const PLATE_VALIDATION_ERROR =
  "Ingresá una patente válida, p. ej. AB123CD o ABC123"

/**
 * Normalizes a raw license plate string to uppercase ASCII alphanumeric characters.
 * Must match SQL `normalize_plate(text)` in `supabase/migrations/`.
 */
export function normalizePlate(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
}

/**
 * Returns the Argentine car/pickup plate format, or `null` if invalid.
 * Rejects motorcycles and legacy/non-Argentine plates.
 */
export function getPlateFormat(normalized: string): PlateFormat | null {
  if (MERCOSUR_PLATE_REGEX.test(normalized)) {
    return "mercosur"
  }
  if (OLD_PLATE_REGEX.test(normalized)) {
    return "old"
  }
  return null
}

/**
 * Checks whether an already-normalized plate matches a supported Argentine car/pickup format.
 */
export function isValidPlate(normalized: string): boolean {
  return getPlateFormat(normalized) !== null
}

/**
 * Formats a normalized plate for display (`"AB 123 CD"` or `"ABC 123"`).
 * Returns the input unchanged if it is not a recognized plate format.
 */
export function formatPlateDisplay(normalized: string): string {
  const format = getPlateFormat(normalized)
  if (format === "mercosur") {
    return `${normalized.slice(0, 2)} ${normalized.slice(2, 5)} ${normalized.slice(5, 7)}`
  }
  if (format === "old") {
    return `${normalized.slice(0, 3)} ${normalized.slice(3, 6)}`
  }
  return normalized
}

/**
 * Shared fixture list used to verify parity between TypeScript and SQL `normalize_plate()`.
 */
export const PLATE_TEST_FIXTURES: readonly PlateTestFixture[] = [
  {
    raw: "AB123CD",
    normalized: "AB123CD",
    valid: true,
    format: "mercosur",
    display: "AB 123 CD",
  },
  {
    raw: "ab-123-cd",
    normalized: "AB123CD",
    valid: true,
    format: "mercosur",
    display: "AB 123 CD",
  },
  {
    raw: "  AB 123 cd ",
    normalized: "AB123CD",
    valid: true,
    format: "mercosur",
    display: "AB 123 CD",
  },
  {
    raw: "a.b-123/c d",
    normalized: "AB123CD",
    valid: true,
    format: "mercosur",
    display: "AB 123 CD",
  },
  {
    raw: "ABC123",
    normalized: "ABC123",
    valid: true,
    format: "old",
    display: "ABC 123",
  },
  {
    raw: "  abc.123 ",
    normalized: "ABC123",
    valid: true,
    format: "old",
    display: "ABC 123",
  },
  {
    raw: "A123BCD",
    normalized: "A123BCD",
    valid: false,
    format: null,
    display: "A123BCD",
  },
  {
    raw: "123ABC",
    normalized: "123ABC",
    valid: false,
    format: null,
    display: "123ABC",
  },
  {
    raw: "AB123C",
    normalized: "AB123C",
    valid: false,
    format: null,
    display: "AB123C",
  },
  {
    raw: "AB123CDE",
    normalized: "AB123CDE",
    valid: false,
    format: null,
    display: "AB123CDE",
  },
  {
    raw: "   ",
    normalized: "",
    valid: false,
    format: null,
    display: "",
  },
  {
    raw: "AB123CD'; DROP TABLE vehicles;--",
    normalized: "AB123CDDROPTABLEVEHICLES",
    valid: false,
    format: null,
    display: "AB123CDDROPTABLEVEHICLES",
  },
]
