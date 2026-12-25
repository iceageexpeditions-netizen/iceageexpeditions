/**
 * YouTube and Google Drive video links. Browser-safe.
 * Only an ID ever survives parsing: every URL below is rebuilt from it, so nothing a user typed
 * can reach an iframe `src`.
 */
export type VideoProvider = "youtube" | "drive"

export type VideoLink = {
  provider: VideoProvider
  id: string
  /** Stored in the database and used as the iframe source. */
  embedUrl: string
  /** Page on YouTube or Drive for a person to open. */
  watchUrl: string
  thumbnailUrl: string
}

export const VIDEO_PROVIDER_LABEL: Record<VideoProvider, string> = { youtube: "YouTube", drive: "Google Drive" }
export const VIDEO_PROVIDER_MIME: Record<VideoProvider, string> = { youtube: "video/youtube", drive: "video/google-drive" }

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com"])
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const DRIVE_ID = /^[A-Za-z0-9_-]{20,100}$/
const DRIVE_RESOURCE_KEY = /^[A-Za-z0-9_-]{1,64}$/

/** Parse a pasted link or a stored embed URL. Null for anything that is not a YouTube or Drive video. */
export function parseVideoLink(raw: string): VideoLink | null {
  const text = raw.trim()
  if (!text || text.length > 2000) return null
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password || url.port) return null

  const segments = url.pathname.split("/").filter(Boolean)
  if (url.hostname === "youtu.be") return youtube(segments[0])
  if (YOUTUBE_HOSTS.has(url.hostname)) {
    if (segments[0] === "watch") return youtube(url.searchParams.get("v"))
    if (["shorts", "embed", "live"].includes(segments[0] ?? "")) return youtube(segments[1])
    return null
  }
  if (url.hostname === "drive.google.com") {
    const key = url.searchParams.get("resourcekey")
    // /file/d/<id>/view, or /file/u/0/d/<id>/view when several Google accounts are signed in.
    const marker = segments[0] === "file" ? segments.indexOf("d") : -1
    if (marker > 0) return drive(segments[marker + 1], key)
    if (segments[0] === "open" || segments[0] === "uc") return drive(url.searchParams.get("id"), key)
  }
  return null
}

function youtube(id: string | null | undefined): VideoLink | null {
  if (!id || !YOUTUBE_ID.test(id)) return null
  return {
    provider: "youtube",
    id,
    embedUrl: `https://www.youtube.com/embed/${id}`,
    watchUrl: `https://www.youtube.com/watch?v=${id}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  }
}

function drive(id: string | null | undefined, resourceKey: string | null): VideoLink | null {
  if (!id || !DRIVE_ID.test(id)) return null
  // Files shared before late 2021 can only be opened with the resource key from their link.
  const key = resourceKey && DRIVE_RESOURCE_KEY.test(resourceKey) ? resourceKey : null
  const query = key ? `?resourcekey=${key}` : ""
  return {
    provider: "drive",
    id,
    embedUrl: `https://drive.google.com/file/d/${id}/preview${query}`,
    watchUrl: `https://drive.google.com/file/d/${id}/view${query}`,
    thumbnailUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w640${key ? `&resourcekey=${key}` : ""}`,
  }
}

/** Embed URL for a player the visitor chose to open. */
export function playerUrl(video: VideoLink, autoplay: boolean): string {
  if (video.provider !== "youtube") return video.embedUrl
  return `${video.embedUrl}?rel=0&playsinline=1${autoplay ? "&autoplay=1" : ""}`
}

/** Muted, looping, control-free embed for the homepage hero. Drive has no such mode, so it returns null. */
export function backgroundPlayerUrl(video: VideoLink): string | null {
  if (video.provider !== "youtube") return null
  return `${video.embedUrl}?autoplay=1&mute=1&loop=1&playlist=${video.id}&controls=0&disablekb=1&playsinline=1&rel=0`
}
