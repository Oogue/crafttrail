import { useState } from "react"
import { CalendarDays, Clock3, MapPin } from "lucide-react"
import { Button } from "@/components/Button"
import { Chip } from "@/components/Chip"
import { ScreenHeader } from "@/components/ScreenHeader"
import { type Screen, type EventData } from "@/types"

export function EventsScreen({
  navigate,
  toast,
  events,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
  events: EventData[]
}) {
  const [booked, setBooked] = useState<string[]>([])
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Gather & learn"
        subtitle="Craft events around the city"
        goBack={() => navigate("more")}
        action={<CalendarDays size={22} />}
      />
      <main className="content">
        <div className="chip-row">
          <Chip active>All events</Chip>
          <Chip>Workshops</Chip>
          <Chip>Fairs</Chip>
        </div>
        <div className="event-list">
          {events.map((event) => (
            <article key={event.title}>
              <div className="event-image">
                <img src={event.image} alt={event.title} />
                <span>{event.displayDate}</span>
              </div>
              <div className="event-body">
                <span>{event.type}</span>
                <h3>{event.title}</h3>
                <p>
                  <MapPin size={14} /> {event.place}
                </p>
                <p>
                  <Clock3 size={14} /> {event.time} · {event.spots} spots
                </p>
                <Button
                  variant={booked.includes(event.title) ? "ghost" : "secondary"}
                  onClick={() => {
                    setBooked([...booked, event.title])
                    toast(`You’re going to ${event.title}`)
                  }}
                >
                  {booked.includes(event.title) ? "Saved" : "Save my spot"}
                </Button>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
