"use server"

import type { CatalogItemInput } from "@workspace/core"
import type {
  ArchiveCatalogItemResult,
  CreateCatalogItemResult,
  RenameCatalogItemResult,
  ReorderCatalogItemsResult,
  RestoreCatalogItemResult,
} from "@/lib/catalog"
import {
  archiveCatalogItem,
  createCatalogItem,
  renameCatalogItem,
  reorderCatalogItems,
  restoreCatalogItem,
} from "@/lib/catalog-mutations"

export async function createWorkCategoryAction(
  input: CatalogItemInput
): Promise<CreateCatalogItemResult> {
  return createCatalogItem("work_categories", input)
}

export async function renameWorkCategoryAction(
  id: string,
  input: CatalogItemInput
): Promise<RenameCatalogItemResult> {
  return renameCatalogItem("work_categories", id, input)
}

export async function archiveWorkCategoryAction(
  id: string
): Promise<ArchiveCatalogItemResult> {
  return archiveCatalogItem("work_categories", id)
}

export async function restoreWorkCategoryAction(
  id: string
): Promise<RestoreCatalogItemResult> {
  return restoreCatalogItem("work_categories", id)
}

export async function reorderWorkCategoriesAction(
  orderedIds: string[]
): Promise<ReorderCatalogItemsResult> {
  return reorderCatalogItems("work_categories", orderedIds)
}
