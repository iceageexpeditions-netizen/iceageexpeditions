/**
 * Issues a short-lived Vercel Blob upload URL to signed-in staff, limited to one new pathname,
 * one content type, and the size cap for that folder. finishMediaUploadAction records the file.
 */
import { issueSignedToken } from "@vercel/blob"
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client"
import { uploadTarget } from "@/lib/media-blob"
import { blobUploadPath } from "@/lib/media-format"
import { getOpsStaff } from "@/lib/ops-auth"
import { StaffPermission, requireStaff } from "@/lib/staff"

const UPLOAD_WINDOW_MS = 30 * 60 * 1000

export async function POST(request: Request): Promise<Response> {
  const staff = await getOpsStaff()
  if (!staff) return Response.json({ error: "Sign in again to upload." }, { status: 401 })
  try {
    await requireStaff(staff.id, StaffPermission.catalogWrite)
  } catch {
    return Response.json({ error: "This desk role cannot upload media." }, { status: 403 })
  }
  if (uploadTarget() !== "blob") return Response.json({ error: "Media storage is not connected." }, { status: 503 })

  try {
    const body = (await request.json()) as HandleUploadPresignedBody
    if (body.type !== "blob.generate-presigned-url") return Response.json({ error: "Unsupported request." }, { status: 400 })
    const result = await handleUploadPresigned({
      body,
      request,
      // The SDK insists on a key, but only uses it to verify completion callbacks, which are refused above.
      webhookPublicKey: process.env.BLOB_WEBHOOK_PUBLIC_KEY || "unused",
      getSignedToken: async (pathname) => {
        const target = blobUploadPath(pathname)
        if (!target) throw new Error("Upload path was rejected")
        const limits = {
          allowedContentTypes: [target.mimeType],
          maximumSizeInBytes: target.maxBytes,
          validUntil: Date.now() + UPLOAD_WINDOW_MS,
        }
        return {
          token: await issueSignedToken({ pathname, operations: ["put"], ...limits }),
          urlOptions: { ...limits, allowOverwrite: false, addRandomSuffix: false, cacheControlMaxAge: 31_536_000 },
        }
      },
    })
    return Response.json(result)
  } catch (error) {
    console.error("[media] upload URL failed", error instanceof Error ? error.message : String(error))
    return Response.json({ error: "The upload could not be started." }, { status: 400 })
  }
}
