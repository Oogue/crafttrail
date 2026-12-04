import type { ReactNode } from "react"
import { AlertTriangle, LoaderCircle, SearchX } from "lucide-react"

/**
 * Loading / empty / error states for data screens, built from the existing
 * .quiet-card style so every screen looks the same while it waits or fails.
 */
export function StatusCard({
  kind,
  title,
  detail,
  action,
}: {
  kind: "loading" | "empty" | "error"
  title: string
  detail?: string
  action?: ReactNode
}) {
  const Icon =
    kind === "loading"
      ? LoaderCircle
      : kind === "error"
        ? AlertTriangle
        : SearchX
  return (
    <div className="quiet-card" role={kind === "error" ? "alert" : "status"}>
      <Icon
        size={20}
        className={kind === "loading" ? "animate-spin" : undefined}
      />
      <div>
        <strong>{title}</strong>
        {detail && <p>{detail}</p>}
        {action}
      </div>
    </div>
  )
}
