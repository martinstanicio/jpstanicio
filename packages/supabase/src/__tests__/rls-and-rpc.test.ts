import { execFileSync } from "node:child_process"
import { type SupabaseClient, createClient } from "@supabase/supabase-js"
import { PLATE_TEST_FIXTURES } from "@workspace/core"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { Database } from "../database.types"
import type { DashboardStats, PublicVehicleHistory } from "../types"

type SupabaseEnvConfig = {
  apiUrl: string
  anonKey: string
  serviceRoleKey: string
  mailpitUrl: string
}

type MailpitMessageSummary = {
  ID: string
  Subject: string
  To: Array<{ Address: string }>
}

type MailpitListResponse = {
  messages?: MailpitMessageSummary[]
}

type MailpitMessageDetail = {
  HTML?: string
  Text?: string
  Subject?: string
}

function loadLocalSupabaseConfig(): SupabaseEnvConfig {
  const envUrl =
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const envAnon =
    process.env.SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const envService = process.env.SUPABASE_SERVICE_ROLE_KEY
  const envMailpit = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324"

  if (envUrl && envAnon && envService) {
    return {
      apiUrl: envUrl,
      anonKey: envAnon,
      serviceRoleKey: envService,
      mailpitUrl: envMailpit,
    }
  }

  const raw = execFileSync("supabase", ["status", "-o", "json"], {
    encoding: "utf8",
  })
  const jsonStart = raw.indexOf("{")
  if (jsonStart === -1) {
    throw new Error(`Unable to parse supabase status output:\n${raw}`)
  }

  const parsed = JSON.parse(raw.slice(jsonStart)) as {
    API_URL?: string
    ANON_KEY?: string
    PUBLISHABLE_KEY?: string
    SERVICE_ROLE_KEY?: string
    MAILPIT_URL?: string
  }

  const apiUrl = envUrl ?? parsed.API_URL
  const anonKey = envAnon ?? parsed.PUBLISHABLE_KEY ?? parsed.ANON_KEY
  const serviceRoleKey = envService ?? parsed.SERVICE_ROLE_KEY
  const mailpitUrl = parsed.MAILPIT_URL ?? envMailpit

  if (!apiUrl || !anonKey || !serviceRoleKey) {
    throw new Error(
      "Missing local Supabase API URL or keys from supabase status"
    )
  }

  return { apiUrl, anonKey, serviceRoleKey, mailpitUrl }
}

async function fetchLatestOtp(
  mailpitUrl: string,
  email: string
): Promise<{ otp: string; subject: string; body: string }> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const listRes = await fetch(`${mailpitUrl}/api/v1/messages`)
    if (!listRes.ok) {
      throw new Error(`Mailpit request failed: ${listRes.status}`)
    }
    const listData = (await listRes.json()) as MailpitListResponse
    const match = listData.messages?.find((msg) =>
      msg.To.some((recipient) => recipient.Address.toLowerCase() === email)
    )
    if (match) {
      const detailRes = await fetch(`${mailpitUrl}/api/v1/message/${match.ID}`)
      if (!detailRes.ok) {
        throw new Error(`Mailpit detail request failed: ${detailRes.status}`)
      }
      const detail = (await detailRes.json()) as MailpitMessageDetail
      const body = detail.Text || detail.HTML || ""
      const otpMatch = /\b(\d{6})\b/.exec(body)
      if (otpMatch?.[1]) {
        return {
          otp: otpMatch[1],
          subject: detail.Subject ?? match.Subject,
          body,
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }

  throw new Error(`Timed out waiting for 6-digit OTP email for ${email}`)
}

describe("Supabase RLS, OTP Auth & RPC integration", () => {
  let config: SupabaseEnvConfig
  let anonClient: SupabaseClient<Database>
  let serviceClient: SupabaseClient<Database>
  let staffClient: SupabaseClient<Database>
  const createdVehicleIds: string[] = []

  beforeAll(async () => {
    config = loadLocalSupabaseConfig()

    anonClient = createClient<Database>(config.apiUrl, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    serviceClient = createClient<Database>(
      config.apiUrl,
      config.serviceRoleKey,
      {
        auth: { persistSession: false, autoRefreshToken: false },
      }
    )

    staffClient = createClient<Database>(config.apiUrl, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // Clear Mailpit inbox before requesting OTP so we always read the fresh token
    await fetch(`${config.mailpitUrl}/api/v1/messages`, { method: "DELETE" })

    const staffEmail = "taller@spracing.local"
    const { error: otpSendError } = await staffClient.auth.signInWithOtp({
      email: staffEmail,
      options: { shouldCreateUser: false },
    })
    expect(otpSendError).toBeNull()

    const { otp, subject, body } = await fetchLatestOtp(
      config.mailpitUrl,
      staffEmail
    )
    expect(subject).toContain("Tu código de acceso")
    expect(body).toContain("Tu código de acceso")

    const { data: verifyData, error: verifyError } =
      await staffClient.auth.verifyOtp({
        email: staffEmail,
        token: otp,
        type: "email",
      })
    expect(verifyError).toBeNull()
    expect(verifyData.user?.email).toBe(staffEmail)
  })

  afterAll(async () => {
    if (createdVehicleIds.length > 0) {
      await serviceClient
        .from("visits")
        .delete()
        .in("vehicle_id", createdVehicleIds)
      await serviceClient.from("vehicles").delete().in("id", createdVehicleIds)
    }
  })

  describe("anon access controls", () => {
    it("denies direct SELECT on private tables for anon", async () => {
      const restrictedTables = [
        "vehicles",
        "visits",
        "visit_items",
        "visit_mechanics",
        "vehicle_makes",
        "work_categories",
        "profiles",
      ] as const

      for (const table of restrictedTables) {
        const { data, error } = await anonClient
          .from(table)
          .select("*")
          .limit(5)
        expect(data === null || data.length === 0).toBe(true)
        expect(error).not.toBeNull()
      }
    })

    it("allows anon SELECT on businesses and business_hours, and denies UPDATE", async () => {
      const { data: businesses, error: bizError } = await anonClient
        .from("businesses")
        .select("slug, name")
        .order("slug")

      expect(bizError).toBeNull()
      expect(businesses).toHaveLength(2)
      expect(businesses?.map((b) => b.slug)).toEqual([
        "elnuevopalacio",
        "spracing",
      ])

      const { data: hours, error: hoursError } = await anonClient
        .from("business_hours")
        .select("business_slug, weekday, opens_at, closes_at")
        .eq("business_slug", "spracing")

      expect(hoursError).toBeNull()
      expect(hours && hours.length).toBeGreaterThan(0)

      const { error: updateError } = await anonClient
        .from("businesses")
        .update({ name: "Hacked" })
        .eq("slug", "spracing")

      expect(updateError).not.toBeNull()
    })

    it("denies anon execution of get_dashboard_stats, save_business_info, and update_visit", async () => {
      const { data, error } = await anonClient.rpc("get_dashboard_stats", {
        p_period: "month",
        p_series_mode: "30d",
      })
      expect(data).toBeNull()
      expect(error).not.toBeNull()

      const { error: bizRpcErr } = await anonClient.rpc("save_business_info", {
        p_slug: "spracing",
        p_phone: "+541199999999",
        p_hours: [],
      })
      expect(bizRpcErr).not.toBeNull()

      const { error: visitRpcErr } = await anonClient.rpc("update_visit", {
        p_visit_id: "bbbb1111-1111-4111-8111-111111111111",
        p_visit_date: "2026-12-01",
        p_odometer_km: 1000,
        p_items: [],
        p_mechanic_ids: ["11111111-1111-4111-8111-111111111111"],
      })
      expect(visitRpcErr).not.toBeNull()
    })

    it("rejects OTP signup for unknown emails when signup is disabled", async () => {
      const unknownClient = createClient<Database>(
        config.apiUrl,
        config.anonKey,
        {
          auth: { persistSession: false, autoRefreshToken: false },
        }
      )
      const { error } = await unknownClient.auth.signInWithOtp({
        email: "nobody@example.com",
        options: { shouldCreateUser: false },
      })
      expect(error).not.toBeNull()
    })
  })

  describe("normalize_plate & get_vehicle_history parity and privacy", () => {
    it("normalizes all PLATE_TEST_FIXTURES identically to TypeScript", async () => {
      for (const fixture of PLATE_TEST_FIXTURES) {
        const { data, error } = await anonClient.rpc("normalize_plate", {
          raw_plate: fixture.raw,
        })
        expect(error).toBeNull()
        expect(data).toBe(fixture.normalized)
      }
    })

    it("returns public history for every valid fixture matching seeded plates and null for invalid fixtures", async () => {
      for (const fixture of PLATE_TEST_FIXTURES) {
        const { data, error } = await anonClient.rpc("get_vehicle_history", {
          p_plate: fixture.raw,
        })
        expect(error).toBeNull()

        if (!fixture.valid) {
          expect(data).toBeNull()
        } else {
          const history = data as PublicVehicleHistory | null
          expect(history).not.toBeNull()
          expect(history?.plate).toBe(fixture.normalized)
        }
      }
    })

    it("exposes strictly whitelisted fields and zero private fields in get_vehicle_history", async () => {
      const { data, error } = await anonClient.rpc("get_vehicle_history", {
        p_plate: "ab-123-cd",
      })
      expect(error).toBeNull()

      const history = data as PublicVehicleHistory | null
      expect(history).not.toBeNull()
      if (!history) {
        return
      }

      expect(Object.keys(history).sort()).toEqual([
        "make",
        "model",
        "next_service",
        "plate",
        "version",
        "visits",
        "year",
      ])

      const rawHistory = history as unknown as Record<string, unknown>
      expect(rawHistory.id).toBeUndefined()
      expect(rawHistory.vin).toBeUndefined()
      expect(rawHistory.engine).toBeUndefined()
      expect(rawHistory.created_by).toBeUndefined()
      expect(rawHistory.updated_by).toBeUndefined()
      expect(rawHistory.deleted_at).toBeUndefined()

      expect(history.plate).toBe("AB123CD")
      expect(history.make).toBe("Volkswagen")
      expect(history.model).toBe("Gol Trend")
      expect(history.next_service?.km).toBe(95000)
      expect(history.visits).toHaveLength(2)

      const firstVisit = history.visits[0]
      const secondVisit = history.visits[1]
      expect(firstVisit).toBeDefined()
      expect(secondVisit).toBeDefined()
      if (firstVisit && secondVisit) {
        expect(firstVisit.visit_date >= secondVisit.visit_date).toBe(true)
      }

      for (const visit of history.visits) {
        expect(Object.keys(visit).sort()).toEqual([
          "items",
          "odometer_km",
          "visit_date",
        ])
        const rawVisit = visit as unknown as Record<string, unknown>
        expect(rawVisit.id).toBeUndefined()
        expect(rawVisit.internal_note).toBeUndefined()
        expect(rawVisit.mechanics).toBeUndefined()
        expect(rawVisit.created_by).toBeUndefined()
        expect(rawVisit.updated_by).toBeUndefined()
      }

      const serialized = JSON.stringify(history)
      expect(serialized).not.toContain("Nota interna privada")
      expect(serialized).not.toContain("9BWAB45U8JP000001")
      expect(serialized).not.toContain("CFZ 1.6 8V")
      expect(serialized).not.toContain("Juan Pablo")
    })

    it("hides seeded soft-deleted vehicles from public lookup", async () => {
      const { data, error } = await anonClient.rpc("get_vehicle_history", {
        p_plate: "ZZ999ZZ",
      })
      expect(error).toBeNull()
      expect(data).toBeNull()
    })
  })

  describe("authenticated staff operations, constraints & soft-delete hiding", () => {
    it("reads dashboard stats as authenticated user", async () => {
      const { data, error } = await staffClient.rpc("get_dashboard_stats", {
        p_period: "all",
        p_series_mode: "30d",
      })
      expect(error).toBeNull()

      const stats = data as DashboardStats | null
      expect(stats).not.toBeNull()
      if (!stats) {
        return
      }

      expect(stats.kpis.distinct_vehicles_all_time).toBeGreaterThanOrEqual(2)
      expect(stats.visits_series).toHaveLength(30)
      expect(stats.top_categories.length).toBeGreaterThan(0)
      expect(stats.top_models.length).toBeGreaterThan(0)
      expect(stats.upcoming_services.length).toBeGreaterThanOrEqual(2)
      expect(stats.upcoming_services[0]?.is_overdue).toBe(true)
      expect(stats.recent_visits.length).toBeGreaterThan(0)
    })

    it("prevents renaming or archiving locked vehicle make 'Otra'", async () => {
      const { data: otra } = await staffClient
        .from("vehicle_makes")
        .select("id")
        .eq("is_locked", true)
        .single()
      expect(otra).not.toBeNull()
      if (!otra) {
        return
      }

      const { error: renameError } = await staffClient
        .from("vehicle_makes")
        .update({ name: "Otra modificada" })
        .eq("id", otra.id)
      expect(renameError).not.toBeNull()

      const { error: archiveError } = await staffClient
        .from("vehicle_makes")
        .update({ archived_at: new Date().toISOString() })
        .eq("id", otra.id)
      expect(archiveError).not.toBeNull()
    })

    it("rejects overlapping business_hours via constraint trigger", async () => {
      const { error } = await staffClient.from("business_hours").insert({
        business_slug: "spracing",
        weekday: 1,
        opens_at: "11:00",
        closes_at: "13:00",
      })
      expect(error).not.toBeNull()
    })

    it("blocks hard DELETE on vehicles and hides soft-deleted vehicles from staff and public", async () => {
      const { data: make } = await staffClient
        .from("vehicle_makes")
        .select("id")
        .eq("name", "Toyota")
        .single()
      expect(make).not.toBeNull()
      if (!make) {
        return
      }

      const { data: insertedVehicle, error: insertError } = await staffClient
        .from("vehicles")
        .insert({
          plate: "ae-456-fg",
          make_id: make.id,
          model: "Etios",
          year: 2019,
          vin: "PRIVATEVIN123",
          engine: "PRIVATEENGINE",
        })
        .select("id, plate, created_by")
        .single()

      expect(insertError).toBeNull()
      expect(insertedVehicle).not.toBeNull()
      if (!insertedVehicle) {
        return
      }

      createdVehicleIds.push(insertedVehicle.id)
      expect(insertedVehicle.plate).toBe("AE456FG")
      expect(insertedVehicle.created_by).toBe(
        "11111111-1111-4111-8111-111111111111"
      )

      // Hard delete is denied for authenticated role
      const { error: deleteError } = await staffClient
        .from("vehicles")
        .delete()
        .eq("id", insertedVehicle.id)
      expect(deleteError).not.toBeNull()

      // Normal active-row update works directly via RLS
      const { error: updateModelError } = await staffClient
        .from("vehicles")
        .update({ version: "1.5 XLS" })
        .eq("id", insertedVehicle.id)
      expect(updateModelError).toBeNull()

      // Insert a visit for this vehicle
      const { data: category } = await staffClient
        .from("work_categories")
        .select("id")
        .eq("name", "Frenos")
        .single()
      expect(category).not.toBeNull()
      if (!category) {
        return
      }

      const { data: insertedVisit, error: visitInsertError } = await staffClient
        .from("visits")
        .insert({
          vehicle_id: insertedVehicle.id,
          odometer_km: 52000,
          internal_note: "Nota ultra privada",
        })
        .select("id")
        .single()
      expect(visitInsertError).toBeNull()
      expect(insertedVisit).not.toBeNull()
      if (!insertedVisit) {
        return
      }

      const { error: itemInsertError } = await staffClient
        .from("visit_items")
        .insert({
          visit_id: insertedVisit.id,
          position: 0,
          category_id: category.id,
          description: "Cambio de pastillas",
        })
      expect(itemInsertError).toBeNull()

      // Visible publicly before soft delete (without internal_note)
      const { data: publicBefore } = await anonClient.rpc(
        "get_vehicle_history",
        { p_plate: "AE456FG" }
      )
      const beforeHistory = publicBefore as PublicVehicleHistory | null
      expect(beforeHistory).not.toBeNull()
      expect(beforeHistory?.version).toBe("1.5 XLS")
      expect(beforeHistory?.visits).toHaveLength(1)
      expect(JSON.stringify(beforeHistory)).not.toContain("Nota ultra privada")

      // anon cannot call soft_delete_visit or soft_delete_vehicle
      const { error: anonSoftDeleteVisitErr } = await anonClient.rpc(
        "soft_delete_visit",
        { p_visit_id: insertedVisit.id }
      )
      expect(anonSoftDeleteVisitErr).not.toBeNull()

      const { error: anonSoftDeleteVehicleErr } = await anonClient.rpc(
        "soft_delete_vehicle",
        { p_vehicle_id: insertedVehicle.id }
      )
      expect(anonSoftDeleteVehicleErr).not.toBeNull()

      // Soft delete visit -> hidden from staff and public history visits
      const { data: visitDeleted, error: softDeleteVisitErr } =
        await staffClient.rpc("soft_delete_visit", {
          p_visit_id: insertedVisit.id,
        })
      expect(softDeleteVisitErr).toBeNull()
      expect(visitDeleted).toBe(true)

      const { data: visitSelectAfter } = await staffClient
        .from("visits")
        .select("id")
        .eq("id", insertedVisit.id)
      expect(visitSelectAfter).toEqual([])

      const { data: publicAfterVisitDelete } = await anonClient.rpc(
        "get_vehicle_history",
        { p_plate: "AE456FG" }
      )
      expect(
        (publicAfterVisitDelete as PublicVehicleHistory | null)?.visits
      ).toEqual([])

      // Soft delete vehicle via RPC -> hidden from authenticated SELECT and public lookup
      const { data: vehicleDeleted, error: softDeleteError } =
        await staffClient.rpc("soft_delete_vehicle", {
          p_vehicle_id: insertedVehicle.id,
        })
      expect(softDeleteError).toBeNull()
      expect(vehicleDeleted).toBe(true)

      // Hidden from authenticated SELECT
      const { data: afterStaffSelect } = await staffClient
        .from("vehicles")
        .select("id")
        .eq("id", insertedVehicle.id)
      expect(afterStaffSelect).toEqual([])

      // Hidden from public lookup
      const { data: publicAfter } = await anonClient.rpc(
        "get_vehicle_history",
        { p_plate: "AE456FG" }
      )
      expect(publicAfter).toBeNull()
    })

    it("atomically updates or rolls back businesses and business_hours via save_business_info", async () => {
      const { data: origBiz } = await staffClient
        .from("businesses")
        .select(
          "address, place_id, lat, lng, phone, whatsapp_number, whatsapp_message"
        )
        .eq("slug", "spracing")
        .single()
      const { data: origHours } = await staffClient
        .from("business_hours")
        .select("weekday, opens_at, closes_at")
        .eq("business_slug", "spracing")
        .order("weekday")
        .order("opens_at")

      expect(origBiz).not.toBeNull()
      expect(origHours && origHours.length).toBeGreaterThan(0)
      if (!origBiz || !origHours) {
        return
      }

      try {
        // Overlapping hours must roll back the parent businesses update too
        const { error: overlapErr } = await staffClient.rpc(
          "save_business_info",
          {
            p_slug: "spracing",
            p_address: "SHOULD ROLL BACK",
            p_phone: "+541100000000",
            p_hours: [
              { weekday: 1, opens_at: "08:30", closes_at: "13:00" },
              { weekday: 1, opens_at: "12:00", closes_at: "18:00" },
            ],
          }
        )
        expect(overlapErr).not.toBeNull()

        const { data: afterRollbackBiz } = await staffClient
          .from("businesses")
          .select("address, phone")
          .eq("slug", "spracing")
          .single()
        expect(afterRollbackBiz?.address).toBe(origBiz.address)
        expect(afterRollbackBiz?.phone).toBe(origBiz.phone)

        const { data: afterRollbackHours } = await staffClient
          .from("business_hours")
          .select("weekday, opens_at, closes_at")
          .eq("business_slug", "spracing")
          .order("weekday")
          .order("opens_at")
        expect(afterRollbackHours).toEqual(origHours)

        // Valid save updates both atomically
        const { error: saveErr } = await staffClient.rpc("save_business_info", {
          p_slug: "spracing",
          p_address: "Av. Warnes 1255, CABA",
          p_phone: "+541148550000",
          p_hours: [{ weekday: 1, opens_at: "09:00", closes_at: "17:00" }],
        })
        expect(saveErr).toBeNull()

        const { data: updatedBiz } = await staffClient
          .from("businesses")
          .select("address, phone")
          .eq("slug", "spracing")
          .single()
        expect(updatedBiz?.address).toBe("Av. Warnes 1255, CABA")
        expect(updatedBiz?.phone).toBe("+541148550000")

        const { data: updatedHours } = await staffClient
          .from("business_hours")
          .select("weekday, opens_at, closes_at")
          .eq("business_slug", "spracing")
        expect(updatedHours).toEqual([
          { weekday: 1, opens_at: "09:00:00", closes_at: "17:00:00" },
        ])
      } finally {
        await staffClient.rpc("save_business_info", {
          p_slug: "spracing",
          p_address: origBiz.address ?? undefined,
          p_place_id: origBiz.place_id ?? undefined,
          p_lat: origBiz.lat ?? undefined,
          p_lng: origBiz.lng ?? undefined,
          p_phone: origBiz.phone ?? undefined,
          p_whatsapp_number: origBiz.whatsapp_number ?? undefined,
          p_whatsapp_message: origBiz.whatsapp_message ?? undefined,
          p_hours: origHours.map((h) => ({
            weekday: h.weekday,
            opens_at: h.opens_at.slice(0, 5),
            closes_at: h.closes_at.slice(0, 5),
          })),
        })
      }
    })

    it("atomically updates or rolls back visits, visit_items, and visit_mechanics via update_visit", async () => {
      const { data: make } = await staffClient
        .from("vehicle_makes")
        .select("id")
        .eq("name", "Ford")
        .single()
      const { data: categories } = await staffClient
        .from("work_categories")
        .select("id, name")
        .in("name", ["Frenos", "Motor"])

      expect(make).not.toBeNull()
      expect(categories && categories.length).toBe(2)
      if (!make || !categories || categories.length < 2) {
        return
      }
      const cat1 = categories[0]!
      const cat2 = categories[1]!

      const { data: veh, error: vehErr } = await staffClient
        .from("vehicles")
        .insert({
          plate: "AD789GH",
          make_id: make.id,
          model: "Ka",
          year: 2020,
        })
        .select("id")
        .single()
      expect(vehErr).toBeNull()
      expect(veh).not.toBeNull()
      if (!veh) {
        return
      }
      createdVehicleIds.push(veh.id)

      const { data: vis, error: visErr } = await staffClient
        .from("visits")
        .insert({
          vehicle_id: veh.id,
          visit_date: "2026-12-01",
          odometer_km: 30000,
          internal_note: "Original note",
        })
        .select("id")
        .single()
      expect(visErr).toBeNull()
      expect(vis).not.toBeNull()
      if (!vis) {
        return
      }

      await staffClient.from("visit_items").insert({
        visit_id: vis.id,
        position: 0,
        category_id: cat1.id,
        description: "Original item",
      })
      await staffClient.from("visit_mechanics").insert({
        visit_id: vis.id,
        profile_id: "11111111-1111-4111-8111-111111111111",
      })

      // Invalid mechanic FK must roll back visit update and item delete/insert
      const { error: rollbackErr } = await staffClient.rpc("update_visit", {
        p_visit_id: vis.id,
        p_visit_date: "2026-12-02",
        p_odometer_km: 35000,
        p_internal_note: "Should roll back",
        p_items: [
          {
            position: 0,
            category_id: cat2.id,
            description: "Should roll back",
            parts: null,
          },
        ],
        p_mechanic_ids: ["99999999-9999-4999-8999-999999999999"],
      })
      expect(rollbackErr).not.toBeNull()

      const { data: visAfterRollback } = await staffClient
        .from("visits")
        .select("odometer_km, internal_note")
        .eq("id", vis.id)
        .single()
      expect(visAfterRollback).toEqual({
        odometer_km: 30000,
        internal_note: "Original note",
      })

      const { data: itemsAfterRollback } = await staffClient
        .from("visit_items")
        .select("category_id, description")
        .eq("visit_id", vis.id)
      expect(itemsAfterRollback).toEqual([
        { category_id: cat1.id, description: "Original item" },
      ])

      const { data: mechsAfterRollback } = await staffClient
        .from("visit_mechanics")
        .select("profile_id")
        .eq("visit_id", vis.id)
      expect(mechsAfterRollback).toEqual([
        { profile_id: "11111111-1111-4111-8111-111111111111" },
      ])

      // Valid update replaces parent and children atomically and deduplicates mechanic IDs
      const { data: returnedPlate, error: updateErr } = await staffClient.rpc(
        "update_visit",
        {
          p_visit_id: vis.id,
          p_visit_date: "2026-12-02",
          p_odometer_km: 35000,
          p_next_service_km: 45000,
          p_next_service_date: "2027-06-02",
          p_internal_note: "Updated note",
          p_items: [
            {
              position: 0,
              category_id: cat2.id,
              description: "Updated item",
              parts: "New part",
            },
          ],
          p_mechanic_ids: [
            "11111111-1111-4111-8111-111111111111",
            "22222222-2222-4222-8222-222222222222",
            "11111111-1111-4111-8111-111111111111",
          ],
        }
      )
      expect(updateErr).toBeNull()
      expect(returnedPlate).toBe("AD789GH")

      const { data: visAfterUpdate } = await staffClient
        .from("visits")
        .select(
          "odometer_km, next_service_km, next_service_date, internal_note"
        )
        .eq("id", vis.id)
        .single()
      expect(visAfterUpdate).toEqual({
        odometer_km: 35000,
        next_service_km: 45000,
        next_service_date: "2027-06-02",
        internal_note: "Updated note",
      })

      const { data: itemsAfterUpdate } = await staffClient
        .from("visit_items")
        .select("position, category_id, description, parts")
        .eq("visit_id", vis.id)
      expect(itemsAfterUpdate).toEqual([
        {
          position: 0,
          category_id: cat2.id,
          description: "Updated item",
          parts: "New part",
        },
      ])

      const { data: mechsAfterUpdate } = await staffClient
        .from("visit_mechanics")
        .select("profile_id")
        .eq("visit_id", vis.id)
        .order("profile_id")
      expect(mechsAfterUpdate).toEqual([
        { profile_id: "11111111-1111-4111-8111-111111111111" },
        { profile_id: "22222222-2222-4222-8222-222222222222" },
      ])
    })
  })
})
