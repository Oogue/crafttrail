import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { Plus } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { useMyStore } from "@/hooks/useMyStore"
import {
  isoToManila,
  useCancelEvent,
  useSaveEvent,
  useSellerEvents,
} from "@/hooks/useSeller"
import { loadErrorDetail } from "@/lib/errors"
import { eventBadge } from "@/lib/format"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

type SellerEvent = NonNullable<ReturnType<typeof useSellerEvents>["data"]>[number]

const TYPES = ["Live demonstration", "Hands-on workshop", "Craft fair"]
const manilaToday = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" })
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-PH", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
  })

export function SellerEventsScreen() {
  const navigate = useNavigate()
  const events = useSellerEvents()
  const [editing, setEditing] = useState<SellerEvent | "new" | null>(null)
  const upcoming = (events.data ?? []).filter((e) => !e.cancelled_at).length

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store events"
        subtitle={`${upcoming} upcoming`}
        goBack={() => navigate(paths.seller.dashboard)}
        action={
          <IconButton
            label="Add event"
            icon={Plus}
            onClick={() => setEditing("new")}
          />
        }
      />
      <main className="content">
        {editing ? (
          <EventForm
            key={editing === "new" ? "new" : editing.id}
            event={editing === "new" ? null : editing}
            onDone={() => setEditing(null)}
          />
        ) : (
          <Button
            className="full seller-primary-action"
            icon={Plus}
            onClick={() => setEditing("new")}
          >
            Add event
          </Button>
        )}
        {events.isPending ? (
          <StatusCard kind="loading" title="Loading your events…" />
        ) : events.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your events"
            detail={loadErrorDetail(events.error)}
            action={
              <button className="text-action" onClick={() => events.refetch()}>
                Try again
              </button>
            }
          />
        ) : events.data.length === 0 ? (
          <StatusCard
            kind="empty"
            title="No events yet"
            detail="Invite people into your craft with a demo or workshop."
          />
        ) : (
          <div className="seller-event-list">
            {events.data.map((event) => (
              <article
                key={event.id}
                role="button"
                tabIndex={0}
                onClick={() => !event.cancelled_at && setEditing(event)}
                onKeyDown={(e) =>
                  e.key === "Enter" && !event.cancelled_at && setEditing(event)
                }
                style={event.cancelled_at ? { opacity: 0.6 } : undefined}
              >
                <div>
                  <strong>{eventBadge(event.starts_at)}</strong>
                  <span>{timeLabel(event.starts_at)}</span>
                </div>
                <div>
                  <span>{event.cancelled_at ? "Cancelled" : event.type}</span>
                  <h3>{event.title}</h3>
                  <p>
                    {event.rsvp_count} going ·{" "}
                    {Math.max(0, event.capacity - event.rsvp_count)} of{" "}
                    {event.capacity} spots left
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

type EventFormProps = {
  event: SellerEvent | null
  onDone: () => void
}

function EventForm({ event, onDone }: EventFormProps) {
  const { toast } = useAppState()
  const store = useMyStore()
  const save = useSaveEvent()
  const cancel = useCancelEvent()
  const start = event ? isoToManila(event.starts_at) : null
  const [title, setTitle] = useState(event?.title ?? "")
  const [type, setType] = useState(event?.type ?? TYPES[0]!)
  const [date, setDate] = useState(start?.date ?? "")
  const [time, setTime] = useState(start?.time ?? "")
  const [capacity, setCapacity] = useState(event ? String(event.capacity) : "")
  const [location, setLocation] = useState(
    event?.location ??
      (store.data ? `${store.data.name}, ${store.data.city}` : ""),
  )
  const going = event?.rsvp_count ?? 0
  const capacityNumber = Number(capacity)
  const capacityProblem =
    !capacity || !Number.isInteger(capacityNumber) || capacityNumber < 1
      ? "Spots must be a whole number, at least 1."
      : capacityNumber < going
        ? `${going} people are already going, so spots can’t be fewer than ${going}.`
        : null
  const valid =
    title.trim() && date && time && location.trim() && !capacityProblem

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    save.mutate(
      {
        id: event?.id ?? null,
        title: title.trim(),
        type,
        date,
        time,
        capacity: capacityNumber,
        location: location.trim(),
      },
      {
        onSuccess: () => {
          toast(
            event
              ? `${title.trim()} updated`
              : `${title.trim()} added to Local events`,
          )
          onDone()
        },
      },
    )
  }

  const cancelEvent = () => {
    if (!event) return
    const who = going
      ? ` ${going} ${
          going === 1 ? "person" : "people"
        } will see it as cancelled.`
      : ""
    if (!window.confirm(`Cancel ${event.title}?${who}`)) return
    cancel.mutate(event.id, {
      onSuccess: () => {
        toast(`${event.title} was cancelled`)
        onDone()
      },
    })
  }

  const saveError = save.error as { code?: string } | null
  return (
    <form className="seller-form" onSubmit={submit}>
      <SectionTitle
        eyebrow={event ? "Edit event" : "New event"}
        title={event ? "Update your event" : "Bring people into your craft"}
      />
      <label>
        <span>Event title</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="e.g. Meet the weaver"
        />
      </label>
      <label>
        <span>Event type</span>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <div className="form-split">
        <label>
          <span>Date</span>
          <input
            type="date"
            min={manilaToday()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          <span>Time (Manila)</span>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </label>
      </div>
      <label>
        <span>Available spots</span>
        <input
          type="number"
          min={Math.max(1, going)}
          step="1"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
        />
      </label>
      <label>
        <span>Location</span>
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          maxLength={160}
        />
      </label>
      {capacity && capacityProblem && (
        <small role="alert" style={{ color: "var(--clay)" }}>
          {capacityProblem}
        </small>
      )}
      {save.isError && (
        <small role="alert" style={{ color: "var(--clay)" }}>
          {saveError?.code === "23514"
            ? "Spots can’t be fewer than the people already going."
            : `Couldn’t save. ${loadErrorDetail(save.error)}`}
        </small>
      )}
      <div className="form-actions">
        <Button variant="ghost" onClick={onDone}>
          {event ? "Close" : "Cancel"}
        </Button>
        <Button type="submit" disabled={!valid || save.isPending}>
          {save.isPending
            ? "Saving…"
            : event
              ? "Save changes"
              : "Publish event"}
        </Button>
      </div>
      {event && (
        <button
          type="button"
          className="text-action"
          onClick={cancelEvent}
          disabled={cancel.isPending}
        >
          {cancel.isPending ? "Cancelling…" : "Cancel this event"}
        </button>
      )}
    </form>
  )
}
