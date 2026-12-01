import { useState } from "react"
import { useNavigate } from "react-router"
import {
  Bell,
  Navigation,
  Search,
  SlidersHorizontal,
  Store,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Chip } from "@/components/Chip"
import { IconButton } from "@/components/IconButton"
import { StoreCard } from "@/components/StoreCard"
import { stores } from "@/data/mock"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function MapScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const [selected, setSelected] = useState(0)
  return (
    <div className="screen map-screen">
      <div className="map-top">
        <div className="brand-line">
          <div className="brand-mark">CT</div>
          <div>
            <span>Craft Trail</span>
            <p>Discover what’s made nearby</p>
          </div>
          <IconButton
            label="Notifications"
            icon={Bell}
            onClick={() => navigate(paths.notifications)}
          />
        </div>
        <button className="search-bar" onClick={() => navigate(paths.search)}>
          <Search size={19} />
          <span>Search shops, crafts, or places</span>
          <SlidersHorizontal size={18} />
        </button>
        <div className="chip-row">
          <Chip active>All crafts</Chip>
          <Chip>Textiles</Chip>
          <Chip>Pottery</Chip>
          <Chip>Homeware</Chip>
        </div>
      </div>

      <div
        className="map-canvas"
        aria-label="Map showing craft stores around Makati"
      >
        <div className="map-label label-bgc">BGC</div>
        <div className="map-label label-makati">MAKATI</div>
        <div className="map-label label-pasig">PASIG</div>
        <div className="river" />
        <div className="road road-one" />
        <div className="road road-two" />
        <div className="road road-three" />
        {stores.map((store, index) => (
          <button
            key={store.name}
            className={`map-pin pin-${index + 1} ${
              selected === index ? "selected" : ""
            }`}
            onClick={() => setSelected(index)}
            aria-label={`Select ${store.name}`}
          >
            <Store size={18} />
          </button>
        ))}
        <button
          className="current-location"
          onClick={() => toast("Map centered on your location")}
        >
          <Navigation size={18} fill="currentColor" />
        </button>
      </div>

      <div className="map-preview">
        <StoreCard
          store={stores[selected]}
          compact
          onSelect={() => navigate(paths.explore)}
        />
        <Button
          icon={Navigation}
          onClick={() =>
            toast(`Directions started to ${stores[selected].name}`)
          }
        >
          Directions
        </Button>
      </div>
    </div>
  )
}
