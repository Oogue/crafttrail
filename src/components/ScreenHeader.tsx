import { type ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { IconButton } from "@/components/IconButton"

export function ScreenHeader({
  title,
  subtitle,
  goBack,
  action,
}: {
  title: string
  subtitle?: string
  goBack: () => void
  action?: ReactNode
}) {
  return (
    <header className="screen-header">
      <div className="header-row">
        <IconButton label="Go back" icon={ArrowLeft} onClick={goBack} />
        <div className="header-copy">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="header-action">{action}</div>
      </div>
    </header>
  )
}
