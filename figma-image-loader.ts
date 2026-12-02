'use client'

import type { ImageLoaderProps } from 'next/image'

// Standalone hosting has no Figma image CDN, so Payload upload URLs
// (/api/media/file/...) are served directly by the app.
export default function imageLoader({ src }: ImageLoaderProps) {
  return src
}
