import { describe, expect, it } from "vitest"
import {
  PLATE_TEST_FIXTURES,
  PLATE_VALIDATION_ERROR,
  formatPlateDisplay,
  getPlateFormat,
  isValidPlate,
  normalizePlate,
} from "../plates.js"

describe("plates", () => {
  it("normalizes plates by trimming, uppercasing, and stripping non-alphanumeric chars", () => {
    expect(normalizePlate("ab-123-cd")).toBe("AB123CD")
    expect(normalizePlate("  abc.123 ")).toBe("ABC123")
    expect(normalizePlate("  AB 123 cd ")).toBe("AB123CD")
    expect(normalizePlate("a.b-123/c d")).toBe("AB123CD")
    expect(normalizePlate("   ")).toBe("")
  })

  it("validates only Argentine car/pickup plates (Mercosur AB123CD and old ABC123)", () => {
    expect(isValidPlate("AB123CD")).toBe(true)
    expect(isValidPlate("ABC123")).toBe(true)

    // Motorcycles
    expect(isValidPlate("A123BCD")).toBe(false)
    expect(isValidPlate("123ABC")).toBe(false)

    // Unnormalized / wrong length / garbage / SQL injection
    expect(isValidPlate("ab123cd")).toBe(false)
    expect(isValidPlate("AB-123-CD")).toBe(false)
    expect(isValidPlate("AB123C")).toBe(false)
    expect(isValidPlate("AB123CDE")).toBe(false)
    expect(isValidPlate("123456")).toBe(false)
    expect(isValidPlate("ABCDEF")).toBe(false)
    expect(isValidPlate("")).toBe(false)
    expect(isValidPlate("AB123CD'; DROP TABLE vehicles;--")).toBe(false)
    expect(isValidPlate("SELECT * FROM vehicles")).toBe(false)
  })

  it("detects plate format accurately", () => {
    expect(getPlateFormat("AB123CD")).toBe("mercosur")
    expect(getPlateFormat("ABC123")).toBe("old")
    expect(getPlateFormat("A123BCD")).toBeNull()
    expect(getPlateFormat("")).toBeNull()
  })

  it("formats plates for display", () => {
    expect(formatPlateDisplay("AB123CD")).toBe("AB 123 CD")
    expect(formatPlateDisplay("ABC123")).toBe("ABC 123")
    expect(formatPlateDisplay("INVALID")).toBe("INVALID")
  })

  it("exports consistent PLATE_TEST_FIXTURES and validation error copy", () => {
    expect(PLATE_VALIDATION_ERROR).toContain("AB123CD")
    expect(PLATE_TEST_FIXTURES.length).toBeGreaterThanOrEqual(10)

    for (const fixture of PLATE_TEST_FIXTURES) {
      const normalized = normalizePlate(fixture.raw)
      expect(normalized).toBe(fixture.normalized)
      expect(isValidPlate(normalized)).toBe(fixture.valid)
      expect(getPlateFormat(normalized)).toBe(fixture.format)
      expect(formatPlateDisplay(normalized)).toBe(fixture.display)
    }
  })
})
