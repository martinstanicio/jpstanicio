import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: [
    "@workspace/ui",
    "@workspace/business-info",
    "@workspace/core",
    "@workspace/supabase",
  ],
}

export default nextConfig
