import { Check, MapPin, Star } from "lucide-react"
import { type StoreData } from "@/types"
import { imageOr } from "@/lib/images"

export function StoreCard({
  store,
  onSelect,
  compact = false,
}: {
  store: StoreData
  onSelect: () => void
  compact?: boolean
}) {
  return (
    <article
      className={`store-card ${compact ? "compact" : ""}`}
      onClick={onSelect}
    >
      <img
        src={imageOr(store.image)}
        alt={`${store.category} at ${store.name}`}
      />
      <div className="store-card-body">
        {store.verified !== false && (
          <div className="verified">
            <Check size={11} /> Verified maker
          </div>
        )}
        <h3>{store.name}</h3>
        <p>{store.category}</p>
        <div className="meta-row">
          <span>
            <MapPin size={13} /> {store.distance}
          </span>
          <span>
            <Star size={13} fill="currentColor" /> {store.rating}
          </span>
        </div>
      </div>
    </article>
  )
}
