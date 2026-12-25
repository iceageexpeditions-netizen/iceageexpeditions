/** Server-side check that a pasted video exists and can be embedded. Requests go only to fixed Google hosts. */
import type { VideoLink } from "@/lib/video-link"

const TIMEOUT_MS = 5_000
const NOT_VIDEO = /\.(jpe?g|png|gif|webp|heic|svg|pdf|docx?|xlsx?|pptx?|csv|txt|zip|rar|mp3|wav)$/i

export type VideoLookup =
  | { status: "ok"; title: string | null }
  /** Google did not give a clear answer (timeout, rate limit). The link may still be fine. */
  | { status: "unverified" }
  | { status: "rejected"; message: string }

export async function lookupVideo(video: VideoLink): Promise<VideoLookup> {
  try {
    return video.provider === "youtube" ? await lookupYoutube(video) : await lookupDrive(video)
  } catch {
    return { status: "unverified" }
  }
}

async function lookupYoutube(video: VideoLink): Promise<VideoLookup> {
  const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(video.watchUrl)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (response.status === 400 || response.status === 404) {
    return { status: "rejected", message: "YouTube has no video at that link. Check that it was copied in full." }
  }
  if (response.status === 401 || response.status === 403) {
    return { status: "rejected", message: "This YouTube video is private or does not allow embedding. Set it to Public or Unlisted and allow embedding." }
  }
  if (!response.ok) return { status: "unverified" }
  const data = (await response.json()) as { title?: unknown }
  return { status: "ok", title: typeof data.title === "string" ? data.title : null }
}

async function lookupDrive(video: VideoLink): Promise<VideoLookup> {
  const response = await fetch(video.embedUrl, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) })
  const location = response.headers.get("location")
  const wantsLogin = location !== null && new URL(location, video.embedUrl).hostname === "accounts.google.com"
  if (wantsLogin || response.status === 401 || response.status === 403) {
    return { status: "rejected", message: "This Drive file is private. In Drive, set sharing to “Anyone with the link”, then add it again." }
  }
  if (response.status === 404) {
    return { status: "rejected", message: "Google Drive has no file at that link. Check that it was copied in full." }
  }
  if (!response.ok) return { status: "unverified" }
  const match = /<meta property="og:title" content="([^"]*)"/.exec(await response.text())
  const title = match ? decodeEntities(match[1]) : null
  if (title && NOT_VIDEO.test(title)) return { status: "rejected", message: `“${title}” is not a video file.` }
  return { status: "ok", title }
}

function decodeEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
}
