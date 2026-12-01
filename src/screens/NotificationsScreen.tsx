import { useState } from "react"
import { useNavigate } from "react-router"
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Gift,
  MapPin,
  Navigation,
  Settings2,
} from "lucide-react"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { paths } from "@/lib/paths"

export function NotificationsScreen() {
  const navigate = useNavigate()
  const [enabled, setEnabled] = useState(true)
  const alerts = [
    {
      icon: MapPin,
      tone: "green",
      title: "A verified maker is nearby",
      text: "Habi at Kultura is a 5-minute walk away.",
      time: "Now",
    },
    {
      icon: Gift,
      tone: "gold",
      title: "Double points this weekend",
      text: "Visit any Quezon City craft partner.",
      time: "2h",
    },
    {
      icon: CalendarDays,
      tone: "clay",
      title: "T’nalak weaving demo",
      text: "Few seats left for Saturday at The Alley.",
      time: "Yesterday",
    },
  ]
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Around you"
        subtitle="Timely craft discoveries"
        goBack={() => navigate(paths.profile)}
        action={<Settings2 size={21} />}
      />
      <main className="content">
        <label className="location-permission">
          <div>
            <Navigation size={21} />
            <span>
              <strong>Location alerts</strong>
              <small>Only when there’s something worthwhile</small>
            </span>
          </div>
          <input
            type="checkbox"
            checked={enabled}
            onChange={() => setEnabled(!enabled)}
          />
        </label>
        <SectionTitle eyebrow="Today" title="Your nearby updates" />
        <div className="notification-list">
          {alerts.map((alert) => (
            <article key={alert.title}>
              <div className={`notification-icon ${alert.tone}`}>
                <alert.icon size={20} />
              </div>
              <div>
                <h3>{alert.title}</h3>
                <p>{alert.text}</p>
                <span>{alert.time}</span>
              </div>
              <ChevronRight size={18} />
            </article>
          ))}
        </div>
        <div className="quiet-card">
          <Bell size={20} />
          <div>
            <strong>Quiet by design</strong>
            <p>We group alerts and never send more than two a day.</p>
          </div>
        </div>
      </main>
    </div>
  )
}
