/**
 * Browser-safe media limits, gallery categories, and display formatters.
 * Keep Node built-ins out of this module: client components import it.
 */
import { VIDEO_PROVIDER_LABEL, VIDEO_PROVIDER_MIME } from "@/lib/video-link"

export const IMAGE_MAX_BYTES = 10 * 1024 * 1024
export const IMAGE_MAX_MB = 10

export const EXPEDITION_IMAGE_MAX_BYTES = 4 * 1024 * 1024

export type UploadTarget = "blob" | "disk" | "unconfigured"
export type BlobFolder = "media" | "expeditions"

const BLOB_MAX_BYTES: Record<BlobFolder, number> = { media: IMAGE_MAX_BYTES, expeditions: EXPEDITION_IMAGE_MAX_BYTES }
const BLOB_MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" }

/** Parse `<folder>/<32 hex>.<ext>`, the only pathnames staff uploads may use. Null for anything else, videos included. */
export function blobUploadPath(pathname: string): { folder: BlobFolder; filename: string; mimeType: string; maxBytes: number } | null {
  const match = /^(media|expeditions)\/([0-9a-f]{32}\.(jpg|png|webp))$/.exec(pathname)
  if (!match) return null
  const folder = match[1] as BlobFolder
  return { folder, filename: match[2], mimeType: BLOB_MIME[match[3]], maxBytes: BLOB_MAX_BYTES[folder] }
}

export const GALLERY_CATEGORY_OPTIONS = ["Ladakh", "Spiti", "Zanskar", "On the trail"] as const
export type GalleryCategory = (typeof GALLERY_CATEGORY_OPTIONS)[number]

export function isGalleryCategory(value: string): value is GalleryCategory {
  return (GALLERY_CATEGORY_OPTIONS as readonly string[]).includes(value)
}

export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return null
  const whole = Math.round(seconds)
  const mins = Math.floor(whole / 60)
  const secs = whole % 60
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

/** "YouTube", "Google Drive", or the size of an uploaded file. */
export function formatSource(asset: { mimeType: string; sizeBytes: number }): string {
  if (asset.mimeType === VIDEO_PROVIDER_MIME.youtube) return VIDEO_PROVIDER_LABEL.youtube
  if (asset.mimeType === VIDEO_PROVIDER_MIME.drive) return VIDEO_PROVIDER_LABEL.drive
  return formatBytes(asset.sizeBytes)
}
