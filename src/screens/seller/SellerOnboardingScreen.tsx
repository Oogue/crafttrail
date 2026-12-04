import { useState, type FormEvent } from "react"
import { Navigate, useNavigate } from "react-router"
import { AlertTriangle, LogOut } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { LoadingScreen } from "@/components/LoadingScreen"
import { MapPinPicker, type Pin } from "@/components/MapPinPicker"
import { SectionTitle } from "@/components/SectionTitle"
import { craftCategories, nearestPlace } from "@/data/places"
import { useCreateStore, useMyStore } from "@/hooks/useMyStore"
import { firstName, useProfile } from "@/hooks/useProfile"
import { useSignOut } from "@/hooks/useSignOut"
import { MAKATI, useUserLocation } from "@/hooks/useUserLocation"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function SellerOnboardingScreen() {
  const store = useMyStore()
  const location = useUserLocation()

  if (store.isPending || location.isPending) return <LoadingScreen bare />
  // One store per seller: if it exists, onboarding is done.
  if (store.data) return <Navigate to={paths.seller.dashboard} replace />
  const start = location.data ?? MAKATI
  return <OnboardingForm start={{ lat: start.lat, lng: start.lng }} />
}

function OnboardingForm({ start }: { start: Pin }) {
  const navigate = useNavigate()
  const profile = useProfile()
  const createStore = useCreateStore()
  const { signOut } = useSignOut()
  const { toast } = useAppState()

  const [name, setName] = useState("")
  const [category, setCategory] = useState<string>(craftCategories[0])
  const [description, setDescription] = useState("")
  const [pin, setPin] = useState<Pin>(start)
  const [error, setError] = useState("")

  const valid = name.trim().length > 0 && description.trim().length > 0

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    setError("")
    const place = nearestPlace(pin.lat, pin.lng)
    createStore.mutate(
      {
        name: name.trim(),
        category,
        city: place.city,
        province: place.province,
        description: description.trim(),
        lat: pin.lat,
        lng: pin.lng,
      },
      {
        onSuccess: () => {
          toast(`${name.trim()} is ready`)
          navigate(paths.seller.dashboard, { replace: true })
        },
        onError: (err) => {
          if ((err as { code?: string }).code === "23505") {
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
              placeholder="Your store’s name"
              maxLength={120}
            />
          </label>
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
            <span>Short description</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What do you make, and how?"
              maxLength={300}
            />
          </label>
          <div>
            <span
              style={{
                display: "block",
                marginBottom: 6,
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              Where is your store? Drag the pin.
            </span>
            <MapPinPicker value={pin} onChange={setPin} />
          </div>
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
