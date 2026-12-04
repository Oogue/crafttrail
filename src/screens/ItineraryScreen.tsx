import { useMemo, useRef } from "react"
import { useNavigate } from "react-router"
import { ChevronDown, Navigation, Plus, Trash2, Users } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { StatusCard } from "@/components/StatusCard"
import {
  nextSaturday,
  useAddStop,
  useAveragePrices,
  useItinerary,
  useRemoveStop,
  useUpdateTrip,
} from "@/hooks/useItinerary"
import { useSearchStores } from "@/hooks/useStores"
import { useUserLocation } from "@/hooks/useUserLocation"
import { loadErrorDetail } from "@/lib/errors"
import { clockAfter, distanceKm, googleMapsRoute, km, peso } from "@/lib/format"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"
import { imageOr } from "@/lib/images"

/** Minutes spent at each stop, and a rough city travel estimate. */
const VISIT_MINUTES = 60
const travelMinutes = (kmBetween: number) => Math.round(5 + kmBetween * 4)

type Place = {
  lat: number
  lng: number
}

type Timed<T,> = T & {
  at: string
}

/** Arrival time at each stop: start, then a visit plus travel between stops. */
function schedule<T extends { store?: Place }>(stops: T[], startTime: string) {
  const timed: Timed<T>[] = []
  let elapsed = 0
  let routeKm = 0
  stops.forEach((stop, index) => {
    if (index > 0) {
      const leg = distanceKm(stops[index - 1]!.store!, stop.store!)
      routeKm += leg
      elapsed += VISIT_MINUTES + travelMinutes(leg)
    }
    timed.push({ ...stop, at: clockAfter(startTime, elapsed) })
  })
  return { timed, routeKm }
}

const hiddenPicker = {
  position: "absolute",
  width: 1,
  height: 1,
  opacity: 0,
  pointerEvents: "none",
} as const

function openPicker(input: HTMLInputElement | null) {
  if (!input) return
  if (typeof input.showPicker === "function") input.showPicker()
  else input.focus()
}

export function ItineraryScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const trail = useItinerary()
  const stores = useSearchStores()
  const prices = useAveragePrices()
  const here = useUserLocation().data
  const addStop = useAddStop()
  const removeStop = useRemoveStop()
  const updateTrip = useUpdateTrip()
  const dateInput = useRef<HTMLInputElement>(null)
  const timeInput = useRef<HTMLInputElement>(null)

  const byId = useMemo(
    () => new Map((stores.data ?? []).map((s) => [s.id, s])),
    [stores.data],
  )
  const stops = (trail.data?.stops ?? [])
    .map((stop) => ({ ...stop, store: byId.get(stop.store_id) }))
    .filter((stop) => stop.store)
  const tripDate = trail.data?.trip_date ?? nextSaturday()
  const startTime = (trail.data?.start_time ?? "10:00").slice(0, 5)
  const dateLabel = new Date(`${tripDate}T12:00:00`).toLocaleDateString(
    "en-PH",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
    },
  )
  const weekday = new Date(`${tripDate}T12:00:00`).toLocaleDateString("en-PH", {
    weekday: "long",
  })

  const { timed, routeKm } = schedule(stops, startTime)
  const spend = stops.reduce(
    (sum, stop) => sum + (prices.data?.get(stop.store_id) ?? 0),
    0,
  )

  // Recommended stop: the nearest store (to the last stop, or to you) not on the trail.
  const onTrail = new Set(stops.map((s) => s.store_id))
  const from = stops.length ? stops[stops.length - 1]!.store! : here
  const recommended = (stores.data ?? [])
    .filter((s) => !onTrail.has(s.id))
    .sort((a, b) => (from ? distanceKm(from, a) - distanceKm(from, b) : 0))[0]

  const add = () => {
    if (!recommended) return
    addStop.mutate(recommended.id, {
      onSuccess: () => toast(`${recommended.name} added to your trail`),
      onError: (e) => toast(`Couldn’t add the stop. ${loadErrorDetail(e)}`),
    })
  }

  const remove = (stopId: string, name: string) =>
    removeStop.mutate(
      {
        stopId,
        remaining: stops.filter((s) => s.id !== stopId).map((s) => s.id),
      },
      {
        onSuccess: () => toast(`${name} removed`),
        onError: (e) =>
          toast(`Couldn’t remove the stop. ${loadErrorDetail(e)}`),
      },
    )

  const start = () => {
    if (!stops.length) return
    window.open(
      googleMapsRoute(
        here ?? null,
        stops.map((s) => s.store!),
      ),
      "_blank",
      "noopener",
    )
  }

  const loading = trail.isPending || stores.isPending
  const failed = trail.isError || stores.isError

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title={`${weekday} craft trail`}
        subtitle={`${stops.length} ${
          stops.length === 1 ? "stop" : "stops"
        } · from ${clockAfter(startTime, 0)}`}
        goBack={() => navigate(paths.map)}
        action={
          recommended ? (
            <IconButton label="Add stop" icon={Plus} onClick={add} />
          ) : undefined
        }
      />
      <main className="content">
        <div className="route-map">
          <div className="route-line" />
          {stops.length >= 1 && <span className="route-dot start">1</span>}
          {stops.length >= 2 && <span className="route-dot middle">2</span>}
          {stops.length >= 3 && (
            <span className="route-dot end">{stops.length}</span>
          )}
          <div className="route-place">
            {stops[0]?.store?.city ?? "Your trail"}
          </div>
          <div className="route-time">
            {stops.length > 1
              ? `${km(routeKm)} between stops`
              : "Add stops to plan"}
          </div>
        </div>
        <div className="day-strip">
          <button
            onClick={() => openPicker(dateInput.current)}
            aria-label={`${dateLabel}, change the date`}
          >
            <ChevronDown size={16} /> {dateLabel}
          </button>
          <input
            ref={dateInput}
            type="date"
            value={tripDate}
            min={new Date().toLocaleDateString("en-CA", {
              timeZone: "Asia/Manila",
            })}
            onChange={(e) =>
              e.target.value && updateTrip.mutate({ trip_date: e.target.value })
            }
            style={hiddenPicker}
            tabIndex={-1}
            aria-label="Trip date"
          />
          <span
            role="button"
            tabIndex={0}
            onClick={() => openPicker(timeInput.current)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return
              e.preventDefault()
              openPicker(timeInput.current)
            }}
            aria-label={`Start at ${clockAfter(startTime, 0)}, change the start time`}
          >
            Start at {clockAfter(startTime, 0)}
          </span>
          <input
            ref={timeInput}
            type="time"
            value={startTime}
            onChange={(e) =>
              e.target.value &&
              updateTrip.mutate({ start_time: e.target.value })
            }
            style={hiddenPicker}
            tabIndex={-1}
            aria-label="Start time"
          />
        </div>

        {loading ? (
          <StatusCard kind="loading" title="Loading your trail…" />
        ) : failed ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your trail"
            detail={loadErrorDetail(trail.error ?? stores.error)}
            action={
              <button className="text-action" onClick={() => trail.refetch()}>
                Try again
              </button>
            }
          />
        ) : stops.length === 0 ? (
          <StatusCard
            kind="empty"
            title="No stops yet"
            detail="Add a recommended stop, or add stores from For you."
          />
        ) : (
          <div className="itinerary-list">
            {timed.map((stop, index) => (
              <article key={stop.id}>
                <div className="stop-number">{index + 1}</div>
                <img src={imageOr(stop.store!.image_url)} alt="" />
                <div>
                  <span>{stop.at}</span>
                  <h3>{stop.store!.name}</h3>
                  <p>
                    {stop.store!.specialty || stop.store!.category} ·{" "}
                    {km(stop.store!.distance_km)}
                  </p>
                </div>
                <IconButton
                  label={`Remove ${stop.store!.name}`}
                  icon={Trash2}
                  onClick={() => remove(stop.id, stop.store!.name)}
                />
              </article>
            ))}
          </div>
        )}
        {!loading && recommended && (
          <button
            className="add-stop"
            onClick={add}
            disabled={addStop.isPending}
          >
            <Plus size={19} /> Add recommended stop: {recommended.name}
          </button>
        )}
        <div className="impact-note">
          <Users size={21} />
          <div>
            <strong>
              Your trail supports {stops.length} local{" "}
              {stops.length === 1 ? "store" : "stores"}
            </strong>
            <span>
              Estimated local spend: {peso(spend)} (average piece at each stop)
            </span>
          </div>
        </div>
        <Button
          className="full"
          icon={Navigation}
          disabled={!stops.length}
          onClick={start}
        >
          Start this trail
        </Button>
      </main>
    </div>
  )
}
