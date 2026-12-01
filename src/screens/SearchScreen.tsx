import { useMemo, useState } from "react"
import { useNavigate } from "react-router"
import { Search, X } from "lucide-react"
import { Chip } from "@/components/Chip"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StoreCard } from "@/components/StoreCard"
import { stores } from "@/data/mock"
import { paths } from "@/lib/paths"

export function SearchScreen() {
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("All")
  const [distance, setDistance] = useState(8)
  const results = useMemo(
    () =>
      stores.filter((store) =>
        `${store.name} ${store.category}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [query],
  )
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Find local craft"
        subtitle={`${results.length} places match your trail`}
        goBack={() => navigate(paths.map)}
      />
      <main className="content">
        <label className="input-field search-input">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stores or products"
          />
          {query && (
            <button onClick={() => setQuery("")}>
              <X size={17} />
            </button>
          )}
        </label>
        <SectionTitle eyebrow="Category" title="What are you looking for?" />
        <div className="chip-row wrap">
          {["All", "Textiles", "Pottery", "Homeware", "Jewelry"].map((item) => (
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
            <strong>₱200 — ₱2,500</strong>
          </div>
          <input type="range" min="200" max="5000" defaultValue="2500" />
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
          />
          <label className="toggle-row">
            <span>
              <strong>Verified makers only</strong>
              <small>Community-vetted shops</small>
            </span>
            <input type="checkbox" defaultChecked />
          </label>
        </div>
        <SectionTitle
          title="Nearby results"
          action={<span className="count">{results.length} found</span>}
        />
        <div className="list-stack">
          {results.map((store) => (
            <StoreCard
              key={store.name}
              store={store}
              compact
              onSelect={() => navigate(paths.explore)}
            />
          ))}
        </div>
      </main>
    </div>
  )
}
