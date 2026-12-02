import { LoaderCircle } from "lucide-react"

/** Shown while the session or profile is loading. */
export function LoadingScreen({ bare = false }: { bare?: boolean }) {
  return (
    <div className="screen" style={bare ? { bottom: 0 } : undefined}>
      <div className="success-state" role="status">
        <div>
          <LoaderCircle size={34} className="animate-spin" />
        </div>
        <h2>One moment</h2>
        <p>Loading your craft trail…</p>
      </div>
    </div>
  )
}
