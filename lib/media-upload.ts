/** Browser-side staff uploads. Files go straight to Vercel Blob when it is connected, because Vercel caps request bodies at 4.5 MB. */
import { uploadPresigned } from "@vercel/blob/client"
import {
  finishExpeditionImageAction,
  finishMediaUploadAction,
  getUploadTargetAction,
  uploadMediaAction,
  uploadOpsImage,
  type MediaUploadResult,
} from "@/app/(ops)/ops/cms-actions"
import { EXPEDITION_IMAGE_MAX_BYTES, IMAGE_MAX_BYTES, IMAGE_MAX_MB, type BlobFolder } from "@/lib/media-format"
import { imageKindFromBytes, imageMime, type ImageKind } from "@/lib/media-sniff"

type Failure = { ok: false; message: string }

const UNCONFIGURED: Failure = { ok: false, message: "Media storage is not connected. Add a Vercel Blob store to this project." }

export async function uploadLibraryFile(file: File, onProgress?: (percent: number) => void): Promise<MediaUploadResult> {
  const target = await getUploadTargetAction()
  if (target === "unconfigured") return UNCONFIGURED
  if (target === "disk") return uploadMediaAction(formWith(file))

  if (file.size > IMAGE_MAX_BYTES) return { ok: false, message: `Images must be under ${IMAGE_MAX_MB} MB.` }
  const kind = await sniff(file)
  if (!kind) return { ok: false, message: "Upload a JPEG, PNG, or WebP image." }
  const pathname = await sendToBlob(file, "media", kind, onProgress)
  return finishMediaUploadAction(pathname, file.name)
}

export async function uploadExpeditionImage(file: File): Promise<{ ok: true; url: string } | Failure> {
  const target = await getUploadTargetAction()
  if (target === "unconfigured") return UNCONFIGURED
  if (target === "disk") return uploadOpsImage(formWith(file))

  if (file.size <= 0 || file.size > EXPEDITION_IMAGE_MAX_BYTES) return { ok: false, message: "Images must be under 4 MB." }
  const kind = await sniff(file)
  if (!kind) return { ok: false, message: "Upload a JPEG, PNG, or WebP image." }
  return finishExpeditionImageAction(await sendToBlob(file, "expeditions", kind))
}

async function sniff(file: File): Promise<ImageKind | null> {
  return imageKindFromBytes(new Uint8Array(await file.slice(0, 16).arrayBuffer()))
}

async function sendToBlob(file: File, folder: BlobFolder, kind: ImageKind, onProgress?: (percent: number) => void): Promise<string> {
  const name = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")
  const blob = await uploadPresigned(`${folder}/${name}.${kind}`, file, {
    access: "public",
    contentType: imageMime(kind),
    handleUploadUrl: "/ops/media-upload",
    onUploadProgress: ({ percentage }) => onProgress?.(Math.round(percentage)),
  })
  return blob.pathname
}

function formWith(file: File): FormData {
  const form = new FormData()
  form.set("file", file)
  return form
}
