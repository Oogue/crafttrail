import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { Plus } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { images } from "@/data/mock"
import { type EventData } from "@/types"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function SellerEventsScreen() {
  const navigate = useNavigate()
  const { events, setEvents, toast } = useAppState()
  const emptyForm = {
    title: "",
    type: "Live demonstration",
    date: "",
    time: "",
    spots: "",
  }
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const storeEvents = events.filter(
    (event) => event.place === "Habi at Kultura",
  )
  const valid = Boolean(
    form.title.trim() && form.date && form.time && form.spots,
  )
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    const date = new Date(`${form.date}T00:00:00`)
    const displayDate = date
      .toLocaleDateString("en-US", { month: "short", day: "numeric" })
      .toUpperCase()
    const time = new Date(`${form.date}T${form.time}`).toLocaleTimeString(
      "en-US",
      { hour: "numeric", minute: "2-digit" },
    )
    const added: EventData = {
      id: `event-${Date.now()}`,
      title: form.title.trim(),
      type: form.type,
      date: form.date,
      displayDate,
      time,
      spots: Number(form.spots),
      place: "Habi at Kultura",
      image: images.textiles,
    }
    setEvents([added, ...events])
    setForm(emptyForm)
    setShowForm(false)
    toast(`${added.title} added to Local events`)
  }
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store events"
        subtitle={`${storeEvents.length} upcoming`}
        goBack={() => navigate(paths.seller.dashboard)}
        action={
          <IconButton
            label="Add event"
            icon={Plus}
            onClick={() => setShowForm(true)}
          />
        }
      />
      <main className="content">
        {!showForm && (
          <Button
            className="full seller-primary-action"
            icon={Plus}
            onClick={() => setShowForm(true)}
          >
            Add event
          </Button>
        )}
        {showForm && (
          <form className="seller-form" onSubmit={submit}>
            <SectionTitle
              eyebrow="New event"
              title="Bring people into your craft"
            />
            <label>
              <span>Event title</span>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Meet the weaver"
              />
            </label>
            <label>
              <span>Event type</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option>Live demonstration</option>
                <option>Hands-on workshop</option>
                <option>Craft fair</option>
              </select>
            </label>
            <div className="form-split">
              <label>
                <span>Date</span>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </label>
              <label>
                <span>Time</span>
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                />
              </label>
            </div>
            <label>
              <span>Available spots</span>
              <input
                type="number"
                min="1"
                value={form.spots}
                onChange={(e) => setForm({ ...form, spots: e.target.value })}
              />
            </label>
            <div className="form-actions">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!valid}>
                Publish event
              </Button>
            </div>
          </form>
        )}
        <div className="seller-event-list">
          {storeEvents.map((event) => (
            <article key={event.id}>
              <div>
                <strong>{event.displayDate}</strong>
                <span>{event.time}</span>
              </div>
              <div>
                <span>{event.type}</span>
                <h3>{event.title}</h3>
                <p>{event.spots} available spots</p>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
