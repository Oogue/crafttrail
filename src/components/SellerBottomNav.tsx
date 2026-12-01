import {
  CalendarDays,
  LayoutDashboard,
  MessageCircle,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import { type Screen } from "@/types"

export function SellerBottomNav({
  screen,
  navigate,
}: {
  screen: Screen
  navigate: (screen: Screen) => void
}) {
  const items: { label: string; screen: Screen; icon: LucideIcon }[] = [
    { label: "Dashboard", screen: "seller-dashboard", icon: LayoutDashboard },
    { label: "Products", screen: "seller-products", icon: ShoppingBag },
    { label: "Events", screen: "seller-events", icon: CalendarDays },
    { label: "Messages", screen: "seller-messages", icon: MessageCircle },
    { label: "Profile", screen: "seller-profile", icon: UserRound },
  ]
  return (
    <nav
      className="bottom-nav seller-bottom-nav"
      aria-label="Seller navigation"
    >
      {items.map((item) => {
        const active =
          item.screen === screen ||
          (item.screen === "seller-profile" && screen === "seller-qr")
        return (
          <button
            key={item.screen}
            className={active ? "active" : ""}
            onClick={() => navigate(item.screen)}
          >
            <item.icon size={21} strokeWidth={active ? 2.5 : 1.9} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
