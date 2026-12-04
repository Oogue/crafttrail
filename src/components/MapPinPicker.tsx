import { useEffect, useRef, useState } from "react"
import { Map as MapLibreMap, Marker } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { Check, Navigation, Plus } from "lucide-react"
import { nearestPlace } from "@/data/places"
import { MAP_STYLE } from "@/lib/mapStyle"

export type Pin = {
  lat: number
  lng: number
}

/**
 * Pick a store location: drag the pin (or tap the map), or use the
 * device's current location. Shows the nearest city for the pin.
 */
type Props = {
  value: Pin
  onChange: (pin: Pin) => void
}

export function MapPinPicker({ value, onChange }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const changeRef = useRef(onChange)
  const [locating, setLocating] = useState(false)
  const [notice, setNotice] = useState("")
  const [usedGps, setUsedGps] = useState(false)
  useEffect(() => {
    changeRef.current = onChange
  })

  // Create the map and the draggable pin once.
  useEffect(() => {
    if (!container.current) return
    const map = new MapLibreMap({
      container: container.current,
      style: MAP_STYLE,
      center: [value.lng, value.lat],
      zoom: 14,
      attributionControl: { compact: true },
    })
    const el = document.createElement("div")
    Object.assign(el.style, {
      position: "relative",
      width: "42px",
      height: "42px",
      cursor: "grab",
    })
    const pin = document.createElement("div")
    pin.className = "map-pin selected"
    pin.setAttribute("aria-label", "Store location pin")
    el.appendChild(pin)
    const marker = new Marker({
      element: el,
      draggable: true,
      offset: [0, -30],
    })
      .setLngLat([value.lng, value.lat])
      .addTo(map)
    marker.on("dragend", () => {
      const { lat, lng } = marker.getLngLat()
      changeRef.current({ lat: round(lat), lng: round(lng) })
    })
    map.on("click", (e) => {
      marker.setLngLat(e.lngLat)
      changeRef.current({ lat: round(e.lngLat.lat), lng: round(e.lngLat.lng) })
    })
    mapRef.current = map
    markerRef.current = marker
    return () => map.remove()
    // The map is created once; later value changes move the pin below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the pin where the value says (e.g. after "Use my current location").
  useEffect(() => {
    const marker = markerRef.current
    if (!marker) return
    const at = marker.getLngLat()
    if (
      Math.abs(at.lat - value.lat) > 1e-6 ||
      Math.abs(at.lng - value.lng) > 1e-6
    ) {
      marker.setLngLat([value.lng, value.lat])
      mapRef.current?.easeTo({ center: [value.lng, value.lat] })
    }
  }, [value.lat, value.lng])

  const useMyLocation = () => {
    setNotice("")
    if (!("geolocation" in navigator)) {
      setNotice("Location isn’t available here. Drag the pin instead.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        setUsedGps(true)
        changeRef.current({
          lat: round(pos.coords.latitude),
          lng: round(pos.coords.longitude),
        })
      },
      () => {
        setLocating(false)
        setNotice(
          "We couldn’t get your location. Drag the pin to your store instead.",
        )
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  const place = nearestPlace(value.lat, value.lng)
  return (
    <div>
      <div
        className="route-map"
        ref={container}
        aria-label="Map: drag the pin to your store"
      />
      <button
        type="button"
        className={`photo-add ${usedGps ? "selected" : ""}`}
        onClick={useMyLocation}
        disabled={locating}
      >
        <Navigation size={20} />
        <span>
          <strong>
            {locating ? "Finding your location…" : "Use my current location"}
          </strong>
          <small>
            Pin near {place.city}, {place.province} · {value.lat.toFixed(4)},{" "}
            {value.lng.toFixed(4)}
          </small>
        </span>
        {usedGps ? <Check size={18} /> : <Plus size={18} />}
      </button>
      {notice && (
        <small
          role="alert"
          style={{ display: "block", marginTop: 6, color: "var(--clay)" }}
        >
          {notice}
        </small>
      )}
    </div>
  )
}

const round = (n: number) => Number(n.toFixed(6))
