import { describe, expect, it } from "vitest"
import { resolvePlateRoute } from "@/lib/historial-routing"

describe("resolvePlateRoute", () => {
  it("returns redirect with canonical plate for non-canonical valid Mercosur plates", () => {
    expect(resolvePlateRoute("ab-123-cd")).toEqual({
      kind: "redirect",
      canonical: "AB123CD",
    })
    expect(resolvePlateRoute("ab123cd")).toEqual({
      kind: "redirect",
      canonical: "AB123CD",
    })
    expect(resolvePlateRoute("ab%20123%20cd")).toEqual({
      kind: "redirect",
      canonical: "AB123CD",
    })
  })

  it("returns redirect with canonical plate for non-canonical valid old plates", () => {
    expect(resolvePlateRoute("abc-123")).toEqual({
      kind: "redirect",
      canonical: "ABC123",
    })
  })

  it("returns valid for canonical Mercosur and old plates", () => {
    expect(resolvePlateRoute("AB123CD")).toEqual({
      kind: "valid",
      canonical: "AB123CD",
    })
    expect(resolvePlateRoute("ABC123")).toEqual({
      kind: "valid",
      canonical: "ABC123",
    })
  })

  it("returns invalid for malformed, motorcycle, or unparseable plates", () => {
    expect(resolvePlateRoute("A123BCD")).toEqual({ kind: "invalid" })
    expect(resolvePlateRoute("invalid!")).toEqual({ kind: "invalid" })
    expect(resolvePlateRoute("%ZZ")).toEqual({ kind: "invalid" })
    expect(resolvePlateRoute("")).toEqual({ kind: "invalid" })
  })
})
