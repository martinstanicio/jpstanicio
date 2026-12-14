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

export async function createVehicleMakeAction(
  input: CatalogItemInput
): Promise<CreateCatalogItemResult> {
  return createCatalogItem("vehicle_makes", input)
}

export async function renameVehicleMakeAction(
  id: string,
  input: CatalogItemInput
): Promise<RenameCatalogItemResult> {
  return renameCatalogItem("vehicle_makes", id, input)
}

export async function archiveVehicleMakeAction(
  id: string
): Promise<ArchiveCatalogItemResult> {
  return archiveCatalogItem("vehicle_makes", id)
}

export async function restoreVehicleMakeAction(
  id: string
): Promise<RestoreCatalogItemResult> {
  return restoreCatalogItem("vehicle_makes", id)
}

export async function reorderVehicleMakesAction(
  orderedIds: string[]
): Promise<ReorderCatalogItemsResult> {
  return reorderCatalogItems("vehicle_makes", orderedIds)
}
