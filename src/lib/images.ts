/** Longest side, in pixels, of any photo we upload. */
export const MAX_IMAGE_SIDE = 1600
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]

/**
 * Shrink a photo in the browser so its longest side is at most 1600 px,
 * re-encoded as JPEG. Smaller images are returned unchanged.
 */
export async function resizeImage(
  file: File,
  maxSide = MAX_IMAGE_SIDE,
): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size <= MAX_IMAGE_BYTES) {
    bitmap.close()
    return file
  }
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#ffffff" // transparent PNGs get a white background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("resize failed"))),
      "image/jpeg",
      0.85,
    ),
  )
  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg"
  return new File([blob], name, { type: "image/jpeg" })
}

/** Neutral placeholder (cream with a store outline) for missing photos. */
export const PLACEHOLDER_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#f7f2e8"/><g fill="none" stroke="#b9c7c0" stroke-width="8" stroke-linejoin="round"><path d="M140 130h120v80H140z"/><path d="M128 130l14-34h116l14 34"/><path d="M185 210v-40h30v40"/></g></svg>',
)}`

/** A stored image URL, or the placeholder when there is none. */
export const imageOr = (url: string | null | undefined) =>
  url || PLACEHOLDER_IMAGE
