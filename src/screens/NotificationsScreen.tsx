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
  type LucideIcon,
} from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { useUpcomingEvents } from "@/hooks/useEvents"
import { usePassportSummary } from "@/hooks/usePassport"
import { useProfile, useUpdatePreferences } from "@/hooks/useProfile"
import { useMyRedemptions, useRewards } from "@/hooks/useRewards"
import { useSearchStores } from "@/hooks/useStores"
import { loadErrorDetail } from "@/lib/errors"
import { eventWhen, km } from "@/lib/format"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

const NEARBY_KM = 2
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

type Alert = {
  key: string
  icon: LucideIcon
  tone: "green" | "gold" | "clay"
  title: string
  text: string
  time: string
  to: string
}

export function NotificationsScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const profile = useProfile()
  const savePreferences = useUpdatePreferences()
  const enabled = profile.data?.location_alerts ?? true
  const nearby = useSearchStores({ maxKm: NEARBY_KM, verifiedOnly: true })
  const events = useUpcomingEvents()
  const summary = usePassportSummary()
  const rewards = useRewards()
  const redemptions = useMyRedemptions()
  // "Now" for the one-week window, fixed when the screen opens.
  const [openedAt] = useState(() => Date.now())

  const alerts: Alert[] = []
  if (enabled) {
    for (const store of (nearby.data ?? []).slice(0, 3)) {
      alerts.push({
        key: `store-${store.id}`,
        icon: MapPin,
        tone: "green",
        title: "A verified maker is nearby",
        text: `${store.name} is ${km(store.distance_km)} away.`,
        time: "Now",
        to: paths.exploreWith({ store: store.id }),
      })
    }
  }
  const points = summary.data?.points_balance ?? 0
  const affordable = (rewards.data ?? []).find(
    (r) =>
      r.cost_points <= points && (r.repeatable || !redemptions.data?.get(r.id)),
  )
  if (affordable) {
    alerts.push({
      key: `reward-${affordable.id}`,
      icon: Gift,
      tone: "gold",
      title: "You can redeem a reward",
      text: `You have enough points for ${affordable.title}.`,
      time: "Now",
      to: paths.rewards,
    })
  }
  const soon = (events.data ?? []).filter(
    (e) =>
      !e.cancelled_at && new Date(e.starts_at).getTime() - openedAt < WEEK_MS,
  )
  for (const event of soon) {
    const left = Math.max(0, event.capacity - event.rsvp_count)
    alerts.push({
      key: `event-${event.id}`,
      icon: CalendarDays,
      tone: "clay",
      title: event.title,
      text: `${event.location} · ${
        left === 0 ? "Full" : `${left} ${left === 1 ? "spot" : "spots"} left`
      }`,
      time: eventWhen(event.starts_at),
      to: paths.events,
    })
  }

  const loading =
    profile.isPending ||
    events.isPending ||
    summary.isPending ||
    rewards.isPending
  const error = profile.error ?? events.error ?? summary.error ?? rewards.error

  const toggleAlerts = () =>
    savePreferences.mutate({ location_alerts: !enabled }, {
      onError: (e) => toast(`Couldn’t save. ${loadErrorDetail(e)}`),
    })

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Around you"
        subtitle="Timely craft discoveries"
        goBack={() => navigate(paths.profile)}
        action={
          <IconButton
            label="Settings"
            icon={Settings2}
            onClick={() => navigate(paths.settings)}
          />
        }
      />
      <main className="content">
        <label className="location-permission">
          <div>
            <Navigation size={21} />
            <span>
              <strong>Location alerts</strong>
              <small>Show verified makers near you</small>
            </span>
          </div>
          <input
            type="checkbox"
            checked={enabled}
            disabled={profile.isPending || savePreferences.isPending}
            onChange={toggleAlerts}
            aria-label="Location alerts"
          />
        </label>
        <SectionTitle eyebrow="Today" title="Your nearby updates" />
        {loading ? (
          <StatusCard kind="loading" title="Checking what’s new…" />
        ) : error ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your updates"
            detail={loadErrorDetail(error)}
          />
        ) : alerts.length === 0 ? (
          <StatusCard
            kind="empty"
            title="Nothing new right now"
            detail="Upcoming events, nearby makers and rewards will show here."
          />
        ) : (
          <div className="notification-list">
            {alerts.map((alert) => (
              <article
                key={alert.key}
                role="button"
                tabIndex={0}
                onClick={() => navigate(alert.to)}
                onKeyDown={(e) => e.key === "Enter" && navigate(alert.to)}
              >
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
        )}
        <div className="quiet-card">
          <Bell size={20} />
          <div>
            <strong>Quiet by design</strong>
            <p>
              Alerts appear here when you open the app. We never send push
              notifications.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
