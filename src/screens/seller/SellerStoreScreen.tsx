import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { Button } from "@/components/Button"
import { ImageUpload } from "@/components/ImageUpload"
import { MapPinPicker, type Pin } from "@/components/MapPinPicker"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { craftCategories, nearestPlace } from "@/data/places"
import { useMyStore } from "@/hooks/useMyStore"
import { useUpdateStore } from "@/hooks/useSeller"
import { MAKATI } from "@/hooks/useUserLocation"
import { loadErrorDetail } from "@/lib/errors"
import { imageOr } from "@/lib/images"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

type Store = NonNullable<ReturnType<typeof useMyStore>["data"]>

export function SellerStoreScreen() {
  const navigate = useNavigate()
  const store = useMyStore()
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store details"
        subtitle="What buyers see on the map and in Explore"
        goBack={() => navigate(paths.seller.profile)}
      />
      <main className="content">
        {store.isPending ? (
          <StatusCard kind="loading" title="Loading your store…" />
        ) : store.isError || !store.data ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your store"
            detail={loadErrorDetail(store.error)}
          />
        ) : (
          <StoreForm key={store.data.id} store={store.data} />
        )}
      </main>
    </div>
  )
}

function StoreForm({ store }: { store: Store }) {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const update = useUpdateStore()
  const [name, setName] = useState(store.name)
  const [description, setDescription] = useState(store.description)
  const [category, setCategory] = useState(store.category)
  const [cover, setCover] = useState<File | null>(null)
  const [pin, setPin] = useState<Pin>({
    lat: store.lat ?? MAKATI.lat,
    lng: store.lng ?? MAKATI.lng,
  })
  const valid = name.trim() && description.trim()
  // Preview of a newly chosen cover; released when replaced or on leave.
  const preview = useMemo(
    () => (cover ? URL.createObjectURL(cover) : null),
    [cover],
  )
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    const place = nearestPlace(pin.lat, pin.lng)
    update.mutate(
      {
        name: name.trim(),
        description: description.trim(),
        category,
        city: place.city,
        province: place.province,
        lat: pin.lat,
        lng: pin.lng,
        cover,
      },
      {
        onSuccess: () => {
          toast("Store details saved")
          navigate(paths.seller.profile)
        },
      },
    )
  }

  return (
    <form className="seller-form" onSubmit={submit}>
      <article className="review-store">
        <img src={imageOr(preview ?? store.image_url)} alt="" />
        <div>
          <span>Cover photo</span>
          <h3>{name || "Your store"}</h3>
          <p>
            {store.city}, {store.province}
          </p>
        </div>
      </article>
      <label>
        <span>Store name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
        />
      </label>
      <label>
        <span>Short description</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
        />
      </label>
      <label>
        <span>Category</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {craftCategories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <ImageUpload
        title={store.image_url ? "Replace cover photo" : "Add a cover photo"}
        hint="A wide photo of your shop or workbench"
        file={cover}
        hasExisting={Boolean(store.image_url)}
        onChange={setCover}
      />
      <SectionTitle eyebrow="Map pin" title="Where buyers find you" />
      <MapPinPicker value={pin} onChange={setPin} />
      {update.isError && (
        <small role="alert" style={{ color: "var(--clay)" }}>
          Couldn’t save. {loadErrorDetail(update.error)}
        </small>
      )}
      <div className="form-actions">
        <Button variant="ghost" onClick={() => navigate(paths.seller.profile)}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || update.isPending}>
          {update.isPending ? "Saving…" : "Save store details"}
        </Button>
      </div>
    </form>
  )
}
