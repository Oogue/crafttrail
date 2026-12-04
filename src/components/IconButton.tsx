import { type LucideIcon } from "lucide-react"

export function IconButton({
  label,
  icon: Icon,
  onClick,
  active = false,
}: {
  label: string
  icon: LucideIcon
  onClick?: () => void
  active?: boolean
}) {
  return (
    <button
      className={`icon-button ${active ? "active" : ""}`}
      onClick={onClick}
      aria-label={label}
    >
      <Icon size={20} strokeWidth={2.1} />
    </button>
  )
}
