import { useLocation, useNavigate } from "react-router"
import {
  CircleUserRound,
  Compass,
  Map,
  QrCode,
  Route,
  type LucideIcon,
} from "lucide-react"
import { isWithin, paths } from "@/lib/paths"

const items: {
  label: string
  to: string
  icon: LucideIcon
  isActive: (pathname: string) => boolean
}[] = [
  { label: "Map", to: paths.map, icon: Map, isActive: (p) => p === paths.map },
  {
    label: "Passport",
    to: paths.passport,
    icon: QrCode,
    isActive: (p) => p === paths.passport,
  },
  {
    label: "Explore",
    to: paths.explore,
    icon: Compass,
    isActive: (p) => isWithin(p, paths.explore),
  },
  {
    label: "Plan",
    to: paths.plan,
    icon: Route,
    isActive: (p) => p === paths.plan,
  },
  {
    label: "More",
    to: paths.profile,
    icon: CircleUserRound,
    isActive: (p) =>
      [
        paths.profile,
        paths.settings,
        paths.forYou,
        paths.messages,
        paths.reviews,
        paths.events,
        paths.suggestions,
      ].some((base) => isWithin(p, base)),
  },
]

export function BottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      {items.map((item) => {
        const active = item.isActive(pathname)
        return (
          <button
            key={item.to}
            className={active ? "active" : ""}
            onClick={() => navigate(item.to)}
          >
            <item.icon size={21} strokeWidth={active ? 2.5 : 1.9} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
