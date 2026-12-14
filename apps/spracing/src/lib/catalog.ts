export type CatalogTable = "work_categories" | "vehicle_makes"

export type CatalogKind = "categories" | "makes"

export type CatalogItem = {
  id: string
  name: string
  sortOrder: number
  isLocked: boolean
  archivedAt: string | null
}

export type CatalogActionErrorCode =
  "VALIDATION" | "AUTH" | "LOCKED" | "DUPLICATE" | "NOT_FOUND" | "UNKNOWN"

export type CatalogActionError = {
  ok: false
  code: CatalogActionErrorCode
  error: string
}

export type CreateCatalogItemResult =
  { ok: true; item: CatalogItem } | CatalogActionError

export type RenameCatalogItemResult =
  { ok: true; item: CatalogItem } | CatalogActionError

export type ReorderCatalogItemsResult = { ok: true } | CatalogActionError

export type ArchiveCatalogItemResult =
  { ok: true; id: string; archivedAt: string } | CatalogActionError

export type RestoreCatalogItemResult =
  { ok: true; id: string } | CatalogActionError

/**
 * Normalizes a catalog item name for case-insensitive duplicate comparison.
 */
export function normalizeCatalogName(name: string): string {
  return name.trim().toLowerCase()
}
