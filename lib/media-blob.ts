/**
 * Vercel Blob storage for staff photos. Videos are YouTube or Drive links (lib/video-link.ts), never files. Used when a Blob store is connected; otherwise uploads
 * go to mediaRoot() on disk (lib/media-file.ts).
 */
import { del, head } from "@vercel/blob"
import { blobUploadPath, type UploadTarget } from "@/lib/media-format"
import { imageKindFromBytes, imageMime } from "@/lib/media-sniff"

const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com"
const PREFIX_BYTES = 64

/** Where uploads go. Vercel's own disk is not persistent, so there it is Blob or nothing. */
export function uploadTarget(): UploadTarget {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return "blob"
  return process.env.VERCEL ? "unconfigured" : "disk"
}

export function isBlobUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && url.hostname.endsWith(BLOB_HOST_SUFFIX)
  } catch {
    return false
  }
}

export async function deleteBlob(url: string): Promise<void> {
  await del(url)
}

export type VerifiedBlob = {
  url: string
  filename: string
  mimeType: string
  sizeBytes: number
}

/**
 * Check a finished browser upload against what is really in our store. The browser only supplies
 * the pathname; size, type, and URL come from Blob. A file that fails the checks is deleted.
 */
export async function verifyUploadedBlob(pathname: string): Promise<VerifiedBlob | { error: string }> {
  const target = blobUploadPath(pathname)
  if (!target) return { error: "The upload path was not recognised." }

  const meta = await head(pathname)
  if (meta.size > target.maxBytes) {
    await del(meta.url)
    return { error: "The image is too large." }
  }
  const response = await fetch(meta.url, { headers: { Range: `bytes=0-${PREFIX_BYTES - 1}` }, cache: "no-store" })
  if (!response.ok) throw new Error(`Blob read failed (${response.status})`)
  // Read to the end even if Range was ignored: cancelling a body that Next.js has teed never settles.
  const prefix = new Uint8Array(await response.arrayBuffer()).subarray(0, PREFIX_BYTES)

  const imageKind = imageKindFromBytes(prefix)
  const mimeType = imageKind ? imageMime(imageKind) : null
  const allowed = mimeType !== null && mimeType === meta.contentType && meta.size > 0

  if (!allowed) {
    await del(meta.url)
    return { error: "Upload a JPEG, PNG, or WebP image." }
  }
  return { url: meta.url, filename: target.filename, mimeType, sizeBytes: meta.size }
}
