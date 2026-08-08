import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  serverExternalPackages: ["@xenova/transformers"],
  transpilePackages: ['three'],
  turbopack: {},
  async rewrites() {
    return [
      { source: '/analyze/:path*', destination: '/dashboard/analyze/:path*' },
      { source: '/shop', destination: '/dashboard/shop' },
      { source: '/scanner', destination: '/dashboard/scanner' },
      { source: '/chat', destination: '/dashboard/chat' },
      { source: '/routine', destination: '/dashboard/routine' },
      { source: '/journey', destination: '/dashboard/journey' },
      { source: '/dupe', destination: '/dashboard/dupe' },
      { source: '/profile', destination: '/dashboard/profile' },
    ]
  },
}

export default nextConfig
