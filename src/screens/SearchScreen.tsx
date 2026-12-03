import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { Search, X } from "lucide-react"
import { Chip } from "@/components/Chip"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { loadErrorDetail } from "@/lib/errors"
import { StoreCard } from "@/components/StoreCard"
import { toStoreCard, useSearchStores } from "@/hooks/useStores"
import { peso } from "@/lib/format"
import { paths } from "@/lib/paths"

const CATEGORIES = ["All", "Textiles", "Pottery", "Homeware", "Jewelry"]
const PRICE_MIN = 200
const PRICE_MAX = 5000

/** Wait until typing pauses before searching. */
function useDebounced<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms)
    return () => window.clearTimeout(id)
  }, [value, ms])
  return debounced
}

export function SearchScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get("q") ?? "")
  const [category, setCategory] = useState(params.get("category") ?? "All")
  const [distance, setDistance] = useState(8)
  // null = no price filter (slider at the far right shows "Any price"), so
  // stores that have not listed products yet still appear.
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [verifiedOnly, setVerifiedOnly] = useState(true)
  const search = useDebounced(query)

  const stores = useSearchStores({
    query: search,
    category: category === "All" ? null : category,
    maxKm: distance,
    maxPrice,
    verifiedOnly,
  })
  const results = stores.data ?? []
  const count = stores.isSuccess ? results.length : 0

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Find local craft"
        subtitle={
          stores.isPending
            ? "Searching…"
            : `${count} ${
                count === 1 ? "place matches" : "places match"
              } your trail`
        }
        goBack={() => navigate(paths.map)}
      />
      <main className="content">
        <label className="input-field search-input">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stores or products"
            aria-label="Search stores or products"
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery("")}>
              <X size={17} />
            </button>
          )}
        </label>
        <SectionTitle eyebrow="Category" title="What are you looking for?" />
        <div className="chip-row wrap">
          {CATEGORIES.map((item) => (
            <Chip
              key={item}
              active={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </Chip>
          ))}
        </div>
        <div className="filter-card">
          <div>
            <span>Price range</span>
            <strong>{maxPrice == null ? "Any price" : `Up to ${peso(maxPrice)}`}</strong>
          </div>
          <input
            type="range"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={50}
            value={maxPrice ?? PRICE_MAX}
            onChange={(e) => {
              const value = Number(e.target.value)
              setMaxPrice(value >= PRICE_MAX ? null : value)
            }}
            aria-label="Maximum price"
          />
          <div>
            <span>Distance</span>
            <strong>Within {distance} km</strong>
          </div>
          <input
            type="range"
            min="1"
            max="20"
            value={distance}
            onChange={(e) => setDistance(Number(e.target.value))}
            aria-label="Maximum distance"
          />
          <label className="toggle-row">
            <span>
              <strong>Verified makers only</strong>
              <small>Community-vetted shops</small>
            </span>
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={() => setVerifiedOnly(!verifiedOnly)}
            />
          </label>
        </div>
        <SectionTitle
          title="Nearby results"
          action={<span className="count">{count} found</span>}
        />
        {stores.isPending ? (
          <StatusCard kind="loading" title="Searching nearby makers…" />
        ) : stores.isError ? (
          <StatusCard
            kind="error"
            title="Search didn’t work"
            detail={loadErrorDetail(stores.error)}
            action={
              <button className="text-action" onClick={() => stores.refetch()}>
                Try again
              </button>
            }
          />
        ) : results.length === 0 ? (
          <StatusCard
            kind="empty"
            title="No places match"
            detail="Try a wider distance, a higher price, or another category."
          />
        ) : (
          <div className="list-stack">
            {results.map((store) => (
              <StoreCard
                key={store.id}
                store={toStoreCard(store)}
                compact
                onSelect={() =>
                  navigate(paths.exploreWith({ store: store.id, maxPrice }))
                }
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
