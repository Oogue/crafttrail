import { useState, type FormEvent } from "react"
import { Navigate, useNavigate } from "react-router"
import { AlertTriangle, Check, LogOut, Navigation, Plus } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { LoadingScreen } from "@/components/LoadingScreen"
import { SectionTitle } from "@/components/SectionTitle"
import { craftCategories, places } from "@/data/places"
import { useCreateStore, useMyStore } from "@/hooks/useMyStore"
import { firstName, useProfile } from "@/hooks/useProfile"
import { useSignOut } from "@/hooks/useSignOut"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

type Coords = {
  lat: number
  lng: number
}

export function SellerOnboardingScreen() {
  const navigate = useNavigate()
  const profile = useProfile()
  const store = useMyStore()
  const createStore = useCreateStore()
  const { signOut } = useSignOut()
  const { toast } = useAppState()

  const [name, setName] = useState("")
  const [category, setCategory] = useState<string>(craftCategories[0])
  const [city, setCity] = useState(places[0]!.city)
  const [description, setDescription] = useState("")
  const [coords, setCoords] = useState<Coords | null>(null)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState("")

  if (store.isPending) return <LoadingScreen bare />
  // One store per seller: if it exists, onboarding is done.
  if (store.data) return <Navigate to={paths.seller.dashboard} replace />

  const place = places.find((p) => p.city === city) ?? places[0]!
  const valid = name.trim().length > 0 && description.trim().length > 0

  const useMyLocation = () => {
    setError("")
    if (!("geolocation" in navigator)) {
      setError(
        `Location isn’t available here. We’ll pin the centre of ${city}.`,
      )
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        setCoords({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        })
      },
      () => {
        setLocating(false)
        setError(
          `We couldn’t get your location. We’ll pin the centre of ${city}.`,
        )
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    setError("")
    const { lat, lng } = coords ?? place
    createStore.mutate(
      {
        name: name.trim(),
        category,
        city: place.city,
        province: place.province,
        description: description.trim(),
        lat,
        lng,
      },
      {
        onSuccess: () => {
          toast(`${name.trim()} is ready`)
          navigate(paths.seller.dashboard, { replace: true })
        },
        onError: (err) => {
          const code = (err as { code?: string }).code
          if (code === "23505") {
            navigate(paths.seller.dashboard, { replace: true })
            return
          }
          setError("We couldn’t create your store. Please try again.")
        },
      },
    )
  }

  return (
    <div className="screen scroll-screen" style={{ bottom: 0 }}>
      <div className="seller-hero pattern">
        <div>
          <span>Seller onboarding</span>
          <h1>Set up your store</h1>
          <p>
            Welcome, {firstName(profile.data?.display_name) || "maker"}. This
            takes about a minute.
          </p>
        </div>
        <IconButton label="Sign out" icon={LogOut} onClick={signOut} />
      </div>
      <main className="content seller-content">
        <SectionTitle eyebrow="Your store" title="Tell buyers who you are" />
        <form className="seller-form" onSubmit={submit}>
          <label>
            <span>Store name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Habi at Kultura"
              maxLength={120}
            />
          </label>
          <div className="form-split">
            <label>
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {craftCategories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              <span>City / province</span>
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                {places.map((item) => (
                  <option key={item.city} value={item.city}>
                    {item.city}, {item.province}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <span>Short description</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What do you make, and how?"
              maxLength={300}
            />
          </label>
          <button
            type="button"
            className={`photo-add ${coords ? "selected" : ""}`}
            onClick={useMyLocation}
            disabled={locating}
          >
            <Navigation size={20} />
            <span>
              <strong>
                {coords
                  ? "Current location set"
                  : locating
                    ? "Finding your location…"
                    : "Use my current location"}
              </strong>
              <small>
                {coords
                  ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
                  : `Otherwise we pin the centre of ${place.city}`}
              </small>
            </span>
            {coords ? <Check size={18} /> : <Plus size={18} />}
          </button>
          {error && (
            <div className="pickup-note" role="alert">
              <AlertTriangle size={20} />
              <div>
                <strong>{error}</strong>
              </div>
            </div>
          )}
          <Button
            type="submit"
            className="full"
            disabled={!valid || createStore.isPending}
          >
            {createStore.isPending ? "Creating your store…" : "Create my store"}
          </Button>
        </form>
      </main>
    </div>
  )
}
