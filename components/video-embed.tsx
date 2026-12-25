"use client"

import { useState } from "react"
import { parseVideoLink, playerUrl } from "@/lib/video-link"

/** Responsive 16:9 YouTube or Google Drive player. The stored URL is parsed again, so only those two hosts can load. */
export function VideoEmbed({
  url,
  title,
  autoplay = false,
  className = "",
}: {
  url: string
  title: string
  autoplay?: boolean
  className?: string
}) {
  const video = parseVideoLink(url)
  return (
    <div className={`relative aspect-video w-full overflow-hidden bg-[#1a1d1b] ${className}`}>
      {video ? (
        <iframe
          src={playerUrl(video, autoplay)}
          title={title}
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          // YouTube refuses to play without a referrer.
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-white">This video is not available.</p>
      )}
    </div>
  )
}

/** Provider thumbnail. Loads no player code. Falls back to a dark tile when there is no thumbnail. */
export function VideoThumbnail({ url, alt, className = "h-full w-full object-cover" }: { url: string; alt: string; className?: string }) {
  const src = parseVideoLink(url)?.thumbnailUrl
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) return <div role="img" aria-label={alt} className="h-full w-full bg-[#1a1d1b]" />
  return (
    // Google already serves small thumbnails, so the image optimizer would only add cost.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" className={className} onError={() => setFailedSrc(src)} />
  )
}
