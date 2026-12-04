import { useLocation, useNavigate } from "react-router"
import {
  CalendarDays,
  LayoutDashboard,
  MessageCircle,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import { isWithin, paths } from "@/lib/paths"

const items: {
  label: string
  to: string
  icon: LucideIcon
  isActive: (pathname: string) => boolean
}[] = [
  {
    label: "Dashboard",
    to: paths.seller.dashboard,
    icon: LayoutDashboard,
    isActive: (p) => p === paths.seller.dashboard,
  },
  {
    label: "Products",
    to: paths.seller.products,
    icon: ShoppingBag,
    isActive: (p) => p === paths.seller.products,
  },
  {
    label: "Events",
    to: paths.seller.events,
    icon: CalendarDays,
    isActive: (p) => p === paths.seller.events,
  },
  {
    label: "Messages",
    to: paths.seller.messages,
    icon: MessageCircle,
    isActive: (p) => isWithin(p, paths.seller.messages),
  },
  {
    label: "Profile",
    to: paths.seller.profile,
    icon: UserRound,
    isActive: (p) =>
      p === paths.seller.profile ||
      p === paths.seller.qr ||
      p === paths.seller.store ||
      p === paths.seller.settings,
  },
]

export function SellerBottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (
    <nav
      className="bottom-nav seller-bottom-nav"
      aria-label="Seller navigation"
    >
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
