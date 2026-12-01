import {
  CircleUserRound,
  Compass,
  Map,
  QrCode,
  Route,
  type LucideIcon,
} from "lucide-react"
import { type Screen } from "@/types"

export function BottomNav({
  screen,
  navigate,
}: {
  screen: Screen
  navigate: (screen: Screen) => void
}) {
  const items: { label: string; screen: Screen; icon: LucideIcon }[] = [
    { label: "Map", screen: "map", icon: Map },
    { label: "Passport", screen: "passport", icon: QrCode },
    { label: "Explore", screen: "products", icon: Compass },
    { label: "Plan", screen: "itinerary", icon: Route },
    { label: "More", screen: "more", icon: CircleUserRound },
  ]
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      {items.map((item) => {
        const active =
          item.screen === screen ||
          (item.screen === "products" && screen === "product-detail") ||
          (item.screen === "more" &&
            [
              "profiler",
              "messages",
              "reviews",
              "events",
              "suggestions",
            ].includes(screen))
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
