import { useState } from "react"
import { useNavigate } from "react-router"
import { CalendarDays, Clock3, MapPin } from "lucide-react"
import { Button } from "@/components/Button"
import { Chip } from "@/components/Chip"
import { ScreenHeader } from "@/components/ScreenHeader"
import { StatusCard } from "@/components/StatusCard"
import { useMyRsvps, useRsvp, useUpcomingEvents } from "@/hooks/useEvents"
import { loadErrorDetail } from "@/lib/errors"
import { eventBadge, eventWhen } from "@/lib/format"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"
import { imageOr } from "@/lib/images"

const FILTERS = [
  { label: "All events", type: null },
  { label: "Workshops", type: "Hands-on workshop" },
  { label: "Fairs", type: "Craft fair" },
] as const

export function EventsScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const events = useUpcomingEvents()
  const mine = useMyRsvps()
  const rsvp = useRsvp()
  const [filter, setFilter] = useState<string | null>(null)
  // Cancelled events stay visible (as "Cancelled") only to people who RSVP'd.
  const list = (events.data ?? []).filter(
    (e) =>
      (!filter || e.type === filter) &&
      (!e.cancelled_at || mine.data?.has(e.id)),
  )

  const toggle = (eventId: string, title: string, going: boolean) => {
    if (going && !window.confirm(`Cancel your spot at ${title}?`)) return
    rsvp.mutate({ eventId, going }, {
      onSuccess: (result) => {
        if (result.status === "going") toast(`You’re going to ${title}`)
        else if (result.status === "cancelled") toast("Your spot was released")
        else if (result.status === "full")
          toast("Sorry, that event just filled up")
        else if (result.status === "started")
          toast("That event has already started")
        else if (result.status === "event_cancelled")
          toast("That event was cancelled")
      },
      onError: (error) =>
        toast(`Couldn’t update your spot. ${loadErrorDetail(error)}`),
    })
  }

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Gather & learn"
        subtitle="Craft events around the city"
        goBack={() => navigate(paths.profile)}
        action={<CalendarDays size={22} />}
      />
      <main className="content">
        <div className="chip-row">
          {FILTERS.map((f) => (
            <Chip
              key={f.label}
              active={filter === f.type}
              onClick={() => setFilter(f.type)}
            >
              {f.label}
            </Chip>
          ))}
        </div>
        {events.isPending || mine.isPending ? (
          <StatusCard kind="loading" title="Loading events…" />
        ) : events.isError || mine.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load events"
            detail={loadErrorDetail(events.error ?? mine.error)}
            action={
              <button className="text-action" onClick={() => events.refetch()}>
                Try again
              </button>
            }
          />
        ) : list.length === 0 ? (
          <StatusCard
            kind="empty"
            title="No upcoming events here yet"
            detail="Check another filter or come back soon."
          />
        ) : (
          <div className="event-list">
            {list.map((event) => {
              const going = mine.data.has(event.id)
              const spotsLeft = Math.max(0, event.capacity - event.rsvp_count)
              const cancelled = Boolean(event.cancelled_at)
              const full = spotsLeft === 0 && !going
              const busy =
                rsvp.isPending && rsvp.variables?.eventId === event.id
              return (
                <article key={event.id}>
                  <div className="event-image">
                    <img src={imageOr(event.image_url)} alt={event.title} />
                    <span>{eventBadge(event.starts_at)}</span>
                  </div>
                  <div className="event-body">
                    <span>{cancelled ? "Cancelled" : event.type}</span>
                    <h3>{event.title}</h3>
                    <p>
                      <MapPin size={14} /> {event.location}
                    </p>
                    <p>
                      <Clock3 size={14} /> {eventWhen(event.starts_at)} ·{" "}
                      {spotsLeft === 1
                        ? "1 spot left"
                        : `${spotsLeft} spots left`}
                    </p>
                    <Button
                      variant={going ? "ghost" : "secondary"}
                      disabled={cancelled || full || busy}
                      onClick={() => toggle(event.id, event.title, going)}
                    >
                      {cancelled
                        ? "Cancelled"
                        : busy
                          ? "Saving…"
                          : going
                            ? "Saved · Cancel"
                            : full
                              ? "Full"
                              : "Save my spot"}
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
