import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: [
    "@workspace/auth",
    "@workspace/ui",
    "@workspace/business-info",
    "@workspace/core",
    "@workspace/supabase",
  ],
}

export default nextConfig
