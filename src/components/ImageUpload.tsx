import { useRef, useState } from "react"
import { Camera, Check, Plus } from "lucide-react"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]

/**
 * Pick one image (JPG, PNG, WebP or AVIF, max 5 MB), styled as the existing
 * .photo-add row. The parent uploads it; this only selects and validates.
 */
export function ImageUpload({
  title,
  hint,
  file,
  hasExisting,
  onChange,
}: {
  title: string
  hint: string
  /** Newly picked file, if any. */
  file: File | null
  /** An image is already saved (shown as selected). */
  hasExisting: boolean
  onChange: (file: File | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")
  const selected = Boolean(file) || hasExisting

  const pick = (picked: File | undefined) => {
    if (!picked) return
    if (!IMAGE_TYPES.includes(picked.type)) {
      setError("Please choose a JPG, PNG, WebP or AVIF image.")
      return
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setError("That photo is over 5 MB. Please choose a smaller one.")
      return
    }
    setError("")
    onChange(picked)
  }

  return (
    <>
      <button
        type="button"
        className={`photo-add ${selected ? "selected" : ""}`}
        onClick={() => input.current?.click()}
      >
        <Camera size={21} />
        <span>
          <strong>
            {file
              ? `Photo selected · ${file.name}`
              : hasExisting
                ? "Photo added"
                : title}
          </strong>
          <small>{selected ? "Tap to choose a different photo" : hint}</small>
        </span>
        {selected ? <Check size={18} /> : <Plus size={18} />}
      </button>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        hidden
        aria-label={title}
        onChange={(e) => {
          pick(e.target.files?.[0])
          e.target.value = ""
        }}
      />
      {error && (
        <small
          role="alert"
          style={{ display: "block", marginTop: 6, color: "var(--clay)" }}
        >
          {error}
        </small>
      )}
    </>
  )
}
