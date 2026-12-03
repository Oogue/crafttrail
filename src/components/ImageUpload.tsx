import { useRef, useState } from "react"
import { Camera, Check, Plus } from "lucide-react"
import { IMAGE_TYPES, MAX_IMAGE_BYTES, resizeImage } from "@/lib/images"

/**
 * Pick one image (JPG, PNG, WebP or AVIF), styled as the existing .photo-add
 * row. It is resized in the browser to at most 1600 px and must then be
 * 5 MB or less. The parent uploads it; this only selects and prepares it.
 */
export function ImageUpload({
  title,
  hint,
  file,
  hasExisting,
  onChange,
  /** Newly picked file, if any. */
  /** An image is already saved (shown as selected). */
}: {
  title: string
  hint: string
  file: File | null
  hasExisting: boolean
  onChange: (file: File | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")
  const selected = Boolean(file) || hasExisting

  const [working, setWorking] = useState(false)
  const pick = async (picked: File | undefined) => {
    if (!picked) return
    if (!IMAGE_TYPES.includes(picked.type)) {
      setError("Please choose a JPG, PNG, WebP or AVIF image.")
      return
    }
    setWorking(true)
    try {
      const ready = await resizeImage(picked)
      if (ready.size > MAX_IMAGE_BYTES) {
        setError("That photo is still over 5 MB. Please choose a smaller one.")
        return
      }
      setError("")
      onChange(ready)
    } catch {
      setError("We couldn’t read that image. Please choose another.")
    } finally {
      setWorking(false)
    }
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
          <small>
            {working
              ? "Preparing photo…"
              : selected
                ? "Tap to choose a different photo"
                : hint}
          </small>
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
