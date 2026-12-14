import { beforeEach, describe, expect, it, vi } from "vitest"

const { saveBusinessInfoMock } = vi.hoisted(() => ({
  saveBusinessInfoMock: vi.fn(),
}))

vi.mock("@workspace/business-info/save-business-info", () => ({
  saveBusinessInfo: saveBusinessInfoMock,
}))

import { saveSpRacingBusinessInfoAction } from "@/app/admin/negocio/actions"

describe("saveSpRacingBusinessInfoAction", () => {
  beforeEach(() => {
    saveBusinessInfoMock.mockReset()
  })

  it("binds the 'spracing' slug server-side when invoking saveBusinessInfo", async () => {
    saveBusinessInfoMock.mockResolvedValue({ ok: true })

    const input = {
      address: "Av. Warnes 1250",
      phone: "+54 11 4855-1234",
      hours: [{ weekday: 1, opensAt: "08:30", closesAt: "12:30" }],
    }

    const result = await saveSpRacingBusinessInfoAction(input)

    expect(result).toEqual({ ok: true })
    expect(saveBusinessInfoMock).toHaveBeenCalledTimes(1)
    expect(saveBusinessInfoMock).toHaveBeenCalledWith("spracing", input)
  })
})
