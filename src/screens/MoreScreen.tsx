import { useNavigate } from "react-router"
import {
  CalendarDays,
  ChevronRight,
  Lightbulb,
  MessageCircle,
  Settings2,
  Sparkles,
  Star,
  Store,
  type LucideIcon,
} from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { SectionTitle } from "@/components/SectionTitle"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

const featureItems: {
  to: string
  label: string
  note: string
  icon: LucideIcon
}[] = [
  {
    to: paths.forYou,
    label: "For you",
    note: "Personal picks",
    icon: Sparkles,
  },
  {
    to: paths.messages,
    label: "Messages",
    note: "Talk to stores",
    icon: MessageCircle,
  },
  { to: paths.reviews, label: "Reviews", note: "Share your visit", icon: Star },
  {
    to: paths.events,
    label: "Local events",
    note: "Learn & gather",
    icon: CalendarDays,
  },
  {
    to: paths.suggestions,
    label: "Suggest a feature",
    note: "Help us grow",
    icon: Lightbulb,
  },
]

export function MoreScreen() {
  const navigate = useNavigate()
  const { points, stamps, toast } = useAppState()
  const openRewards = () => navigate(paths.rewards)
  const switchToSeller = () => navigate(paths.seller.dashboard)
  return (
    <div className="screen scroll-screen">
      <div className="profile-top pattern">
        <div className="profile-avatar">M</div>
        <div>
          <span>Mabuhay,</span>
          <h1>Mara Santos</h1>
          <p>Habì Explorer · {stamps} stamps</p>
        </div>
        <IconButton
          label="Profile settings"
          icon={Settings2}
          onClick={() => toast("Profile settings opened")}
        />
      </div>
      <main className="content more-content">
        <button className="profile-reward" onClick={openRewards}>
          <div>
            <small>Trail points</small>
            <strong>{points.toLocaleString()}</strong>
          </div>
          <span>
            View rewards <ChevronRight size={16} />
          </span>
        </button>
        <button className="seller-switch-card" onClick={switchToSeller}>
          <div className="feature-icon">
            <Store size={21} />
          </div>
          <div>
            <strong>Switch to seller view</strong>
            <span>Manage Habi at Kultura</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <SectionTitle eyebrow="Your Craft Trail" title="Explore more" />
        <div className="feature-list">
          {featureItems.map((item) => (
            <button key={item.to} onClick={() => navigate(item.to)}>
              <div className="feature-icon">
                <item.icon size={21} />
              </div>
              <div>
                <strong>{item.label}</strong>
                <span>{item.note}</span>
              </div>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
        <div className="community-note">
          <span>Gawang lokal, kuwentong atin.</span>
          <p>Every trail helps Filipino craft communities thrive.</p>
        </div>
      </main>
    </div>
  )
}
