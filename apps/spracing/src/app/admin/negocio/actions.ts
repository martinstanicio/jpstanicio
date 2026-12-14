"use server"

import {
  type SaveBusinessInfoResult,
  saveBusinessInfo,
} from "@workspace/business-info/save-business-info"
import type { BusinessInfoFormInput } from "@workspace/core"

/**
 * Persists SP Racing's business info with the business slug bound server-side.
 */
export async function saveSpRacingBusinessInfoAction(
  input: BusinessInfoFormInput
): Promise<SaveBusinessInfoResult> {
  return saveBusinessInfo("spracing", input)
}
