import { execFileSync } from "node:child_process"
import { defineConfig, devices } from "@playwright/test"

type SupabaseLocalEnv = {
  url: string
  publishableKey: string
}

const DEFAULT_LOCAL_SUPABASE_URL = "http://127.0.0.1:54321"
const DEFAULT_LOCAL_PUBLISHABLE_KEY =
  "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH"

function resolveLocalSupabaseEnv(): SupabaseLocalEnv {
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const envKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (envUrl && envKey) {
    return { url: envUrl, publishableKey: envKey }
  }

  try {
    const raw = execFileSync("supabase", ["status", "-o", "env"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
    const parsed = new Map<string, string>()
    for (const line of raw.split("\n")) {
      const match = /^([A-Z0-9_]+)="?(.*?)"?$/.exec(line.trim())
      if (match?.[1] && match[2] !== undefined) {
        parsed.set(match[1], match[2])
      }
    }

    const url = envUrl || parsed.get("API_URL") || DEFAULT_LOCAL_SUPABASE_URL
    const publishableKey =
      envKey ||
      parsed.get("PUBLISHABLE_KEY") ||
      parsed.get("ANON_KEY") ||
      DEFAULT_LOCAL_PUBLISHABLE_KEY

    return { url, publishableKey }
  } catch {
    return {
      url: envUrl || DEFAULT_LOCAL_SUPABASE_URL,
      publishableKey: envKey || DEFAULT_LOCAL_PUBLISHABLE_KEY,
    }
  }
}

const supabaseEnv = resolveLocalSupabaseEnv()
const mapsApiKey =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || "e2e-maps-api-key"
const chromiumExecutable =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim() || undefined

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: chromiumExecutable
          ? { executablePath: chromiumExecutable }
          : undefined,
      },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter spracing dev",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: supabaseEnv.url,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabaseEnv.publishableKey,
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: mapsApiKey,
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
        NEXT_PUBLIC_RELATED_SITE_URL: "http://localhost:3001",
      },
    },
    {
      command: "pnpm --filter elnuevopalacio dev",
      url: "http://localhost:3001",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: supabaseEnv.url,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabaseEnv.publishableKey,
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: mapsApiKey,
        NEXT_PUBLIC_SITE_URL: "http://localhost:3001",
        NEXT_PUBLIC_RELATED_SITE_URL: "http://localhost:3000",
      },
    },
  ],
})
