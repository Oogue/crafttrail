import { useState } from "react"
import { useNavigate } from "react-router"
import { ChevronDown, Navigation, Plus, Trash2, Users } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { stores } from "@/data/mock"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function ItineraryScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const [stops, setStops] = useState(stores.slice(0, 2))
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Saturday craft trail"
        subtitle={`${stops.length} stops · 3 hr 20 min`}
        goBack={() => navigate(paths.map)}
        action={
          <IconButton
            label="Add stop"
            icon={Plus}
            onClick={() => stops.length < 3 && setStops(stores)}
          />
        }
      />
      <main className="content">
        <div className="route-map">
          <div className="route-line" />
          <span className="route-dot start">1</span>
          <span className="route-dot middle">2</span>
          {stops.length === 3 && <span className="route-dot end">3</span>}
          <div className="route-place">Makati</div>
          <div className="route-time">22 min total travel</div>
        </div>
        <div className="day-strip">
          <button>
            <ChevronDown size={16} /> Sat, June 14
          </button>
          <span>Start at 10:00 AM</span>
        </div>
        <div className="itinerary-list">
          {stops.map((store, index) => (
            <article key={store.name}>
              <div className="stop-number">{index + 1}</div>
              <img src={store.image} alt="" />
              <div>
                <span>
                  {index === 0
                    ? "10:00 AM"
                    : index === 1
                      ? "11:30 AM"
                      : "1:00 PM"}
                </span>
                <h3>{store.name}</h3>
                <p>
                  {store.category} · {store.distance}
                </p>
              </div>
              <IconButton
                label={`Remove ${store.name}`}
                icon={Trash2}
                onClick={() =>
                  setStops((items) =>
                    items.filter((item) => item.name !== store.name),
                  )
                }
              />
            </article>
          ))}
        </div>
        {stops.length < 3 && (
          <button className="add-stop" onClick={() => setStops(stores)}>
            <Plus size={19} /> Add recommended stop
          </button>
        )}
        <div className="impact-note">
          <Users size={21} />
          <div>
            <strong>
              Your trail supports {stops.length} local maker families
            </strong>
            <span>Estimated direct local spend: ₱2,100</span>
          </div>
        </div>
        <Button
          className="full"
          icon={Navigation}
          onClick={() => toast("Route started — first stop is Habi at Kultura")}
        >
          Start this trail
        </Button>
      </main>
    </div>
  )
}
