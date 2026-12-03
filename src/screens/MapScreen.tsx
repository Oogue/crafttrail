import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router"
import type { Map as MapLibreMap, Marker } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { MAP_STYLE } from "@/lib/mapStyle"
import {
  Bell,
  Navigation,
  RotateCw,
  Search,
  SlidersHorizontal,
  Store,
} from "lucide-react"
import { Button } from "@/components/Button"
import { Chip } from "@/components/Chip"
import { IconButton } from "@/components/IconButton"
import { StoreCard } from "@/components/StoreCard"
import { toStoreCard, useSearchStores } from "@/hooks/useStores"
import { MAKATI, useUserLocation } from "@/hooks/useUserLocation"
import { googleMapsDirections } from "@/lib/format"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

const CATEGORIES = [
  { label: "All crafts", value: null },
  { label: "Textiles", value: "Textiles" },
  { label: "Pottery", value: "Pottery" },
  { label: "Homeware", value: "Homeware" },
] as const

type MapLib = typeof import("maplibre-gl")

// .map-pin is a 42px square rotated -45deg; its tip sits ~30px below centre.
const PIN_TIP_OFFSET: [number, number] = [0, -30]

export function MapScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const location = useUserLocation()
  const [category, setCategory] = useState<string | null>(null)
  const stores = useSearchStores({ category })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const mapContainer = useRef<HTMLDivElement>(null)
  // MapLibre (~300 KB gzipped) loads after the screen renders, so the
  // header, search and store card appear without waiting for it.
  const [lib, setLib] = useState<MapLib | null>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const userMarker = useRef<Marker | null>(null)
  const [pinHosts, setPinHosts] = useState<Record<string, HTMLElement>>({})

  const list = useMemo(() => stores.data ?? [], [stores.data])
  const selected = list.find((s) => s.id === selectedId) ?? list[0]

  // Load MapLibre, then create the map once.
  useEffect(() => {
    let cancelled = false
    let instance: MapLibreMap | null = null
    import("maplibre-gl").then((maplibre) => {
      if (cancelled || !mapContainer.current) return
      instance = new maplibre.Map({
        container: mapContainer.current,
        style: MAP_STYLE,
        center: [MAKATI.lng, MAKATI.lat],
        zoom: 13,
        attributionControl: false,
      })
      instance.addControl(
        new maplibre.AttributionControl({ compact: false }),
        "bottom-left",
      )
      setLib(maplibre)
      setMap(instance)
    })
    return () => {
      cancelled = true
      instance?.remove()
      userMarker.current = null
    }
  }, [])

  // The user's position (real or the Makati fallback).
  useEffect(() => {
    const here = location.data
    if (!lib || !map || !here) return
    if (!userMarker.current) {
      const dot = document.createElement("div")
      dot.setAttribute("aria-label", "Your location")
      Object.assign(dot.style, {
        width: "16px",
        height: "16px",
        borderRadius: "50%",
        background: "#377a9a",
        border: "3px solid white",
        boxShadow: "0 2px 8px rgba(40,55,48,.35)",
      })
      userMarker.current = new lib.Marker({ element: dot })
        .setLngLat([here.lng, here.lat])
        .addTo(map)
    } else {
      userMarker.current.setLngLat([here.lng, here.lat])
    }
  }, [lib, map, location.data])

  // One marker per store; React renders the existing .map-pin into each.
  useEffect(() => {
    if (!lib || !map) return
    const markers: Marker[] = []
    const hosts: Record<string, HTMLElement> = {}
    for (const store of list) {
      const host = document.createElement("div")
      Object.assign(host.style, {
        position: "relative",
        width: "42px",
        height: "42px",
      })
      hosts[store.id] = host
      markers.push(
        new lib.Marker({ element: host, offset: PIN_TIP_OFFSET })
          .setLngLat([store.lng, store.lat])
          .addTo(map),
      )
    }
    // Hand React the marker DOM nodes MapLibre just created (an external
    // system), so the existing .map-pin buttons render into them.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPinHosts(hosts)
    // Frame the visible stores and the user.
    if (list.length) {
      const bounds = new lib.LngLatBounds()
      list.forEach((s) => bounds.extend([s.lng, s.lat]))
      if (location.data) bounds.extend([location.data.lng, location.data.lat])
      map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 0 })
    }
    return () => markers.forEach((m) => m.remove())
  }, [lib, map, list, location.data])

  const recenter = async () => {
    const result = await location.refetch()
    const here = result.data
    if (!here || !map) return
    map.flyTo({ center: [here.lng, here.lat], zoom: 14 })
    toast(
      here.source === "gps"
        ? "Map centered on your location"
        : "Location is off, showing Makati",
    )
  }

  const openDirections = () => {
    if (!selected) return
    window.open(
      googleMapsDirections(selected.lat, selected.lng),
      "_blank",
      "noopener",
    )
  }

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
          {CATEGORIES.map((item) => (
            <Chip
              key={item.label}
              active={category === item.value}
              onClick={() => {
                setCategory(item.value)
                setSelectedId(null)
              }}
            >
              {item.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="map-canvas" aria-label="Map of craft stores near you">
        <div ref={mapContainer} style={{ position: "absolute", inset: 0 }} />
        {list.map((store) => {
          const host = pinHosts[store.id]
          if (!host) return null
          return createPortal(
            <button
              className={`map-pin ${
                selected?.id === store.id ? "selected" : ""
              }`}
              onClick={() => setSelectedId(store.id)}
              aria-label={`Select ${store.name}`}
            >
              <Store size={18} />
            </button>,
            host,
            store.id,
          )
        })}
        <button
          className="current-location"
          aria-label="Center on my location"
          onClick={recenter}
        >
          <Navigation size={18} fill="currentColor" />
        </button>
      </div>

      <div className="map-preview">
        {selected ? (
          <>
            <StoreCard
              store={toStoreCard(selected)}
              compact
              onSelect={() =>
                navigate(paths.exploreWith({ store: selected.id }))
              }
            />
            <Button icon={Navigation} onClick={openDirections}>
              Directions
            </Button>
          </>
        ) : (
          <>
            <article
              className="store-card compact"
              role={stores.isError ? "alert" : "status"}
            >
              <div className="store-card-body">
                <h3>
                  {stores.isError
                    ? "Couldn’t load stores"
                    : stores.isPending
                      ? "Finding makers near you…"
                      : "No stores in this craft yet"}
                </h3>
                <p>
                  {stores.isError
                    ? "Check your connection and try again."
                    : stores.isPending
                      ? "One moment"
                      : "Try another craft or All crafts."}
                </p>
              </div>
            </article>
            {stores.isError ? (
              <Button
                icon={RotateCw}
                variant="ghost"
                onClick={() => stores.refetch()}
              >
                Retry
              </Button>
            ) : (
              <Button icon={Navigation} disabled>
                Directions
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
