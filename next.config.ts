import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const makePublicPreviewURL = (() => {
  const publicURL = process.env.FIGMA_PUBLIC_URL
  if (!publicURL) return undefined

  try {
    return new URL(publicURL)
  } catch {
    return undefined
  }
})()

const nextConfig: NextConfig = {
  // The OAuth protected resource metadata lives at the RFC 9728 path, but a
  // route under `.well-known` would ship a hidden directory in the static
  // output, which the worker deployer refuses. The route is served from a
  // normal segment and rewritten to the standard path instead.
  async rewrites() {
    return [
      {
        source: '/.well-known/oauth-protected-resource/:path*',
        destination: '/oauth-protected-resource/:path*',
      },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    // The Sites build machine has a 4 GiB memory ceiling. Next's SWC minifier
    // is the peak consumer, and OpenNext re-minifies the Worker with esbuild
    // afterwards, so skipping it here keeps the build inside the ceiling.
    webpackConfig.optimization.minimize = false
    // Deployments always build from scratch, so the on-disk webpack cache only
    // costs memory when it is read back at the start of the next build.
    webpackConfig.cache = false

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  // OpenNext reads the traced server output from .next/standalone.
  output: 'standalone',
  // Keep the traced server output lean enough for the Worker host:
  // - @vercel/og ships a font as a Data module, which the host rejects, and
  //   the app does not use ImageResponse.
  // - sharp, libsql, and sass are native/dev-only and cannot run in workerd.
  outputFileTracingExcludes: {
    '*': [
      '**/node_modules/next/dist/compiled/@vercel/og/**',
      '**/node_modules/sass/**',
      '**/node_modules/@img/**',
      '**/node_modules/sharp/**',
      '**/node_modules/@libsql/**',
      '**/node_modules/libsql/**',
    ],
  },
  images: {
    loader: 'custom',
    loaderFile: './figma-image-loader.ts',
  },
  // Don't block publishing or preview deploys on errors if the emitted JS is valid
  typescript: {
    ignoreBuildErrors: true,
  },
  // `next dev` serves the Make preview at a per-sandbox cross-origin host. Next
  // blocks its dev resources (`/_next/*`, HMR WebSocket, internal endpoints)
  // unless the origin is listed here, and a blocked HMR socket stalls Turbopack
  // so the Payload `/admin` panel renders blank in the preview iframe.
  // Dev-only - ignored by `next build`.
  //
  // Next.js compares the Origin hostname without its port for dev resources.
  allowedDevOrigins: makePublicPreviewURL ? [makePublicPreviewURL.hostname] : [],
  // Prerender source maps add ~100 MB per static build worker
  enablePrerenderSourceMaps: false,
  experimental: {
    // Caps static build workers (~250-380 MB each) to lower `next build` peak memory
    cpus: 1,
    // The Sites build machine has a 4 GiB memory ceiling shared with the page
    // cache. Webpack's default production build exceeds it, so lower its peak.
    webpackMemoryOptimizations: true,
    // Payload Admin uses Next Server Actions. In the Make preview proxy, the
    // browser origin is the public sandbox host while `x-forwarded-host` points
    // at the local dev server. Allow only that exact platform-provisioned host.
    serverActions: {
      allowedOrigins: makePublicPreviewURL ? [makePublicPreviewURL.host] : [],
    },
  },
  env: {
    NEXT_PUBLIC_SITE_URL: process.env.FIGMA_PUBLIC_URL || 'http://localhost:3000',
    // NOTE: Do not add FIGMA_OAUTH_CLIENT_SECRET, FIGMA_CONTENT_API_ACCESS_KEY,
    // or any other credential here. Values placed in `env` are inlined into
    // the JavaScript bundle by Next.js at build time and become readable by
    // anyone who can load the app's client assets. Server-side code
    // (payload.config.ts, route handlers, server components) can still read
    // these values from `process.env.*` without declaring them here. Only
    // public, non-secret values that explicitly need to be available in
    // browser code should be added - and those should use the `NEXT_PUBLIC_*`
    // naming convention.
    FIGMA_CONTENT_API_CONTENT_SYSTEM_ID: process.env.FIGMA_CONTENT_API_CONTENT_SYSTEM_ID,
    FIGMA_CONTENT_API_URL: process.env.FIGMA_CONTENT_API_URL,
    FIGMA_OAUTH_CLIENT_ID: process.env.FIGMA_OAUTH_CLIENT_ID,
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
