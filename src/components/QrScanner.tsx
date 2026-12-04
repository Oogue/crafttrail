import { useEffect, useId, useRef } from "react"

export type CameraProblem = "denied" | "unavailable"

/**
 * Live camera QR scanner (html5-qrcode, loaded only when the camera opens).
 * Calls onDecoded once with the scanned text; onCameraError if the camera
 * cannot start (permission denied or no camera).
 */
export function QrScanner({
  onDecoded,
  onCameraError,
}: {
  onDecoded: (text: string) => void
  onCameraError: (problem: CameraProblem) => void
}) {
  const elementId = `qr-reader-${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  // Keep the latest callbacks without restarting the camera.
  const decodedRef = useRef(onDecoded)
  const errorRef = useRef(onCameraError)
  useEffect(() => {
    decodedRef.current = onDecoded
    errorRef.current = onCameraError
  })

  useEffect(() => {
    let cancelled = false
    let finished = false
    let stop: (() => Promise<void>) | null = null

    import("html5-qrcode").then(({ Html5Qrcode }) => {
      if (cancelled) return
      const scanner = new Html5Qrcode(elementId, false)
      stop = async () => {
        try {
          if (scanner.isScanning) await scanner.stop()
          scanner.clear()
        } catch {
          // Already stopped.
        }
      }
      scanner
        .start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 200, height: 200 } },
          (text) => {
            if (finished) return
            finished = true
            void stop?.()
            decodedRef.current(text)
          },
          () => {
            // No QR in this frame; keep scanning.
          },
        )
        .catch((err: unknown) => {
          if (cancelled) return
          const message = String((err as Error)?.message ?? err)
          errorRef.current(
            /NotAllowed|Permission|denied/i.test(message)
              ? "denied"
              : "unavailable",
          )
        })
    })

    return () => {
      cancelled = true
      void stop?.()
    }
  }, [elementId])

  return (
    <div
      id={elementId}
      style={{ width: "100%", overflow: "hidden", borderRadius: 13 }}
    />
  )
}
