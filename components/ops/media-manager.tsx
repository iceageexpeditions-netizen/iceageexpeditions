"use client"

import { useRef, useState, useTransition } from "react"
import { addVideoLinkAction, deleteMediaAction, updateMediaAltAction, type MediaUploadResult } from "@/app/(ops)/ops/cms-actions"
import { MediaThumb } from "@/components/ops/media-thumb"
import { VideoEmbed } from "@/components/video-embed"
import { IMAGE_MAX_BYTES, IMAGE_MAX_MB, formatDuration, formatSource } from "@/lib/media-format"
import { VIDEO_PROVIDER_LABEL, parseVideoLink } from "@/lib/video-link"
import { uploadLibraryFile } from "@/lib/media-upload"
import type { MediaAssetRow } from "@/lib/media-assets"

const ACCEPTED = ".jpg,.jpeg,.png,.webp"

function AssetCard({
  asset,
  canWrite,
  onDeleted,
}: {
  asset: MediaAssetRow
  canWrite: boolean
  onDeleted: (id: string) => void
}) {
  const [altDraft, setAltDraft] = useState(asset.altText ?? "")
  const [altPending, startAlt] = useTransition()
  const [deletePending, startDelete] = useTransition()
  const [copied, setCopied] = useState(false)
  const [altMsg, setAltMsg] = useState("")
  const [deleteMsg, setDeleteMsg] = useState("")
  const [confirming, setConfirming] = useState(false)
  const [playing, setPlaying] = useState(false)
  const isVideo = asset.assetType === "VIDEO"
  const video = isVideo ? parseVideoLink(asset.url) : null
  const durationLabel = formatDuration(asset.durationSeconds)

  function copyUrl() {
    void navigator.clipboard.writeText(video?.watchUrl ?? asset.url).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    })
  }

  function saveAlt() {
    startAlt(async () => {
      const result = await updateMediaAltAction(asset.id, altDraft)
      setAltMsg(result.message)
      window.setTimeout(() => setAltMsg(""), 3000)
    })
  }

  function handleDelete() {
    if (!confirming) {
      setConfirming(true)
      return
    }
    setConfirming(false)
    startDelete(async () => {
      const result = await deleteMediaAction(asset.id)
      if (result.ok) onDeleted(asset.id)
      else {
        setDeleteMsg(result.message)
        window.setTimeout(() => setDeleteMsg(""), 5000)
      }
    })
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_4px_16px_rgba(26,29,27,0.06)]">
      <div className="relative aspect-video overflow-hidden bg-[#1a1d1b]">
        {playing ? (
          <VideoEmbed url={asset.url} title={asset.altText ?? asset.originalName} autoplay />
        ) : (
          <MediaThumb
            url={asset.url}
            alt={asset.altText ?? asset.originalName}
            assetType={asset.assetType}
            durationSeconds={asset.durationSeconds}
          />
        )}
        {isVideo && !playing ? (
          <button type="button" onClick={() => setPlaying(true)} className="absolute inset-0" aria-label={`Play ${asset.originalName}`} />
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="truncate text-sm font-medium text-ink" title={asset.originalName}>
          {asset.originalName}
        </p>
        <p className="text-xs text-muted">
          {isVideo ? "" : `${asset.mimeType} · `}
          {formatSource(asset)}
          {durationLabel ? ` · ${durationLabel}` : ""} · {asset.uploaderName}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyUrl}
            className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-sm font-medium text-ink hover:border-alpine hover:text-alpine"
          >
            {copied ? "Copied!" : "Copy URL"}
          </button>
          {video ? (
            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-sm font-medium text-ink hover:border-alpine hover:text-alpine"
            >
              Open
            </a>
          ) : null}
          {canWrite ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deletePending}
              className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-danger hover:underline disabled:opacity-50"
            >
              {confirming ? "Confirm delete" : deletePending ? "Deleting…" : "Delete"}
            </button>
          ) : null}
        </div>

        {deleteMsg ? <p className="text-sm text-danger">{deleteMsg}</p> : null}

        {canWrite ? (
          <div className="flex gap-2">
            <input
              type="text"
              aria-label={isVideo ? "Video description" : "Alt text"}
              placeholder={isVideo ? "Video description / caption" : "Alt text for accessibility"}
              maxLength={240}
              value={altDraft}
              onChange={(event) => setAltDraft(event.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-paper px-3 text-sm text-ink"
            />
            <button
              type="button"
              onClick={saveAlt}
              disabled={altPending}
              className="inline-flex min-h-11 items-center rounded-md bg-alpine px-3 text-sm font-medium text-white hover:bg-alpine-deep disabled:opacity-50"
            >
              {altPending ? "Saving…" : "Save"}
            </button>
          </div>
        ) : asset.altText ? (
          <p className="text-xs text-muted">{asset.altText}</p>
        ) : null}

        {altMsg ? <p className="text-xs text-alpine-deep">{altMsg}</p> : null}
      </div>
    </article>
  )
}

function VideoLinkForm({ onAdded }: { onAdded: (result: Extract<MediaUploadResult, { ok: true }>) => void }) {
  const [link, setLink] = useState("")
  const [title, setTitle] = useState("")
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const video = parseVideoLink(link)
  const unrecognised = link.trim() !== "" && !video

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!video) return
    setMsg(null)
    start(async () => {
      const result = await addVideoLinkAction(link, title).catch(() => ({ ok: false as const, message: "The video could not be added. Try again." }))
      if (!result.ok) {
        setMsg({ ok: false, text: result.message })
        return
      }
      onAdded(result)
      setLink("")
      setTitle("")
      setMsg({ ok: true, text: result.notice ?? `Added: ${result.originalName}` })
    })
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-paper p-6 shadow-[0_4px_16px_rgba(26,29,27,0.06)]">
      <h2 className="font-display text-xl font-bold tracking-tight text-ink">Add a video link</h2>
      <p className="mt-1 text-sm text-muted">
        Paste a YouTube or Google Drive link. Drive files must be shared with “Anyone with the link”.
      </p>
      <label htmlFor="video-link" className="mt-4 block text-sm font-semibold text-ink">
        Video link
      </label>
      <input
        id="video-link"
        type="text"
        inputMode="url"
        autoComplete="off"
        maxLength={2000}
        value={link}
        onChange={(event) => setLink(event.target.value)}
        placeholder="https://youtu.be/…"
        aria-invalid={unrecognised}
        aria-describedby="video-link-status"
        className="mt-1 min-h-11 w-full rounded-md border border-line bg-paper px-3 text-base text-ink"
      />
      <p id="video-link-status" className={`mt-1 text-xs ${unrecognised ? "text-danger" : "text-muted"}`}>
        {unrecognised
          ? "That is not a link to a single YouTube or Google Drive video."
          : video
            ? `${VIDEO_PROVIDER_LABEL[video.provider]} video found.`
            : "Works with youtu.be, watch, Shorts, and Drive file links."}
      </p>
      <label htmlFor="video-title" className="mt-3 block text-sm font-semibold text-ink">
        Title <span className="font-normal text-muted">(optional; filled in from the video)</span>
      </label>
      <input
        id="video-title"
        type="text"
        maxLength={255}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className="mt-1 min-h-11 w-full rounded-md border border-line bg-paper px-3 text-base text-ink"
      />
      <button
        type="submit"
        disabled={!video || pending}
        className="mt-4 inline-flex min-h-11 items-center rounded-md bg-alpine px-4 text-base font-medium text-white hover:bg-alpine-deep disabled:opacity-50"
      >
        {pending ? "Checking…" : "Add video"}
      </button>
      {msg ? (
        <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-alpine-deep" : "text-danger"}`}>
          {msg.text}
        </p>
      ) : null}
    </form>
  )
}

type FilterType = "all" | "IMAGE" | "VIDEO"

export function MediaManager({ initialAssets, canWrite }: { initialAssets: MediaAssetRow[]; canWrite: boolean }) {
  const [assets, setAssets] = useState(initialAssets)
  const [filter, setFilter] = useState<FilterType>("all")
  const [uploadPending, startUpload] = useTransition()
  const [uploadMsg, setUploadMsg] = useState("")
  const [uploadOk, setUploadOk] = useState(false)
  const [uploadPercent, setUploadPercent] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = filter === "all" ? assets : assets.filter((asset) => asset.assetType === filter)
  const imageCount = assets.filter((asset) => asset.assetType === "IMAGE").length
  const videoCount = assets.filter((asset) => asset.assetType === "VIDEO").length

  function onAdded(result: Extract<MediaUploadResult, { ok: true }>) {
    const { id, assetType, filename, originalName, url, mimeType, sizeBytes, durationSeconds } = result
    setAssets((current) => [
      {
        id,
        assetType,
        filename,
        originalName,
        url,
        mimeType,
        sizeBytes,
        durationSeconds,
        altText: null,
        uploadedByStaffId: "",
        uploaderName: "You",
        createdAt: new Date(),
      },
      ...current,
    ])
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.type.startsWith("video/") || file.size > IMAGE_MAX_BYTES) {
      setUploadOk(false)
      setUploadMsg(
        file.type.startsWith("video/")
          ? "Video files are not uploaded here. Add the video as a YouTube or Google Drive link."
          : `Images must be under ${IMAGE_MAX_MB} MB.`,
      )
      if (inputRef.current) inputRef.current.value = ""
      return
    }
    setUploadMsg("")
    startUpload(async () => {
      const result = await uploadLibraryFile(file, setUploadPercent).catch(() => ({
        ok: false as const,
        message: "The upload did not finish. Check your connection and try again.",
      }))
      setUploadPercent(null)
      if (result.ok) {
        setUploadOk(true)
        setUploadMsg(`Uploaded: ${result.originalName}`)
        onAdded(result)
      } else {
        setUploadOk(false)
        setUploadMsg(result.message)
      }
      if (inputRef.current) inputRef.current.value = ""
      window.setTimeout(() => setUploadMsg(""), 5000)
    })
  }

  const filterBtnClass = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium ${
      active ? "bg-alpine text-white" : "border border-line text-ink hover:border-alpine hover:text-alpine"
    }`

  return (
    <div className="mt-8 space-y-8">
      {canWrite ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-paper p-6 shadow-[0_4px_16px_rgba(26,29,27,0.06)]">
            <h2 className="font-display text-xl font-bold tracking-tight text-ink">Upload photos</h2>
            <p className="mt-1 text-sm text-muted">
              JPEG, PNG, or WebP, up to {IMAGE_MAX_MB} MB. Hero slides and the gallery pick from this library, so upload each photo once.
            </p>
            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-line px-6 py-10 text-center hover:border-alpine">
              <span className="text-base font-medium text-ink">{uploadPending ? `Uploading…${uploadPercent === null ? "" : ` ${uploadPercent}%`}` : "Click to choose a photo"}</span>
              <span className="text-sm text-muted">JPEG · PNG · WebP</span>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED}
                className="sr-only"
                disabled={uploadPending}
                onChange={handleFileChange}
              />
            </label>
            {uploadMsg ? <p className={`mt-3 text-sm ${uploadOk ? "text-alpine-deep" : "text-danger"}`}>{uploadMsg}</p> : null}
          </div>
          <VideoLinkForm onAdded={onAdded} />
        </div>
      ) : null}

      {assets.length === 0 ? (
        <p className="text-base text-muted">No media assets uploaded yet.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={filterBtnClass(filter === "all")} onClick={() => setFilter("all")}>
              All ({assets.length})
            </button>
            <button type="button" className={filterBtnClass(filter === "IMAGE")} onClick={() => setFilter("IMAGE")}>
              Images ({imageCount})
            </button>
            <button type="button" className={filterBtnClass(filter === "VIDEO")} onClick={() => setFilter("VIDEO")}>
              Videos ({videoCount})
            </button>
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-muted">No {filter.toLowerCase()} assets yet.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filtered.map((asset) => (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  canWrite={canWrite}
                  onDeleted={(id) => setAssets((current) => current.filter((row) => row.id !== id))}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}