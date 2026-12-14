"use server"

import {
  type SaveBusinessInfoResult,
  saveBusinessInfo,
} from "@workspace/business-info/save-business-info"
import type { BusinessInfoFormInput } from "@workspace/core"

/**
 * Persists El Nuevo Palacio's business info with the business slug bound server-side.
 */
export async function saveElNuevoPalacioBusinessInfoAction(
  input: BusinessInfoFormInput
): Promise<SaveBusinessInfoResult> {
  return saveBusinessInfo("elnuevopalacio", input)
}
