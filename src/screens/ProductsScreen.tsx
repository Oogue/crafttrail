import { useNavigate, useSearchParams } from "react-router"
import { Heart, Search } from "lucide-react"
import { Button } from "@/components/Button"
import { Chip } from "@/components/Chip"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { loadErrorDetail } from "@/lib/errors"
import {
  useFavoriteIds,
  useProducts,
  useToggleFavorite,
} from "@/hooks/useProducts"
import { useStoreSummary } from "@/hooks/useStores"
import { peso } from "@/lib/format"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

const BANNER_IMAGE =
  "https://images.unsplash.com/photo-1684853918829-b36d6b1e32e7?auto=format&fit=crop&w=900&q=82"

const CHIPS = [
  { label: "For you", filters: {} },
  { label: "Textiles", filters: { category: "Textiles" } },
  { label: "Pottery", filters: { category: "Pottery" } },
  { label: "Gifts", filters: { gifts: "1" } },
] as const

export function ProductsScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const [params, setParams] = useSearchParams()
  const category = params.get("category")
  const maxPrice = params.get("maxPrice")
    ? Number(params.get("maxPrice"))
    : null
  const storeId = params.get("store")
  const giftsOnly = params.get("gifts") === "1"

  const products = useProducts({ category, maxPrice, storeId, giftsOnly })
  const store = useStoreSummary(storeId)
  const favorites = useFavoriteIds()
  const toggleFavorite = useToggleFavorite()

  const activeChip =
    CHIPS.find(
      (chip) =>
        ("category" in chip.filters ? chip.filters.category : null) ===
          category && "gifts" in chip.filters === giftsOnly,
    )?.label ?? null

  // Chips switch category / gifts; a store or price limit from Search stays.
  const chooseChip = (chip: typeof CHIPS[number]) => {
    const next = new URLSearchParams()
    if (storeId) next.set("store", storeId)
    if (maxPrice != null) next.set("maxPrice", String(maxPrice))
    for (const [key, value] of Object.entries(chip.filters))
      next.set(key, value)
    setParams(next, { replace: true })
  }

  const subtitle = store.data
    ? `Pieces from ${store.data.name}`
    : "Made by hands, rooted in place"

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Explore local craft"
        subtitle={subtitle}
        goBack={() => navigate(paths.map)}
        action={
          <IconButton
            label="Search and filter"
            icon={Search}
            onClick={() => navigate(paths.search)}
          />
        }
      />
      <main className="content">
        <div className="feature-banner">
          <img
            src={BANNER_IMAGE}
            alt="Traditional craft market filled with woven baskets"
          />
          <div>
            <span>Featured trail</span>
            <h2>Made in the North</h2>
            <p>Textiles, clay, and stories from Luzon</p>
            <Button
              variant="light"
              onClick={() => toast("Featured trail saved")}
            >
              Explore trail
            </Button>
          </div>
        </div>
        <div className="chip-row">
          {CHIPS.map((chip) => (
            <Chip
              key={chip.label}
              active={activeChip === chip.label}
              onClick={() => chooseChip(chip)}
            >
              {chip.label}
            </Chip>
          ))}
        </div>
        <SectionTitle
          title="Thoughtfully made"
          action={
            storeId ? (
              <button
                className="text-action"
                onClick={() => navigate(paths.reviewsFor({ storeId }))}
              >
                Reviews
              </button>
            ) : (
              <button
                className="text-action"
                onClick={() => navigate(paths.search)}
              >
                Filter
              </button>
            )
          }
        />
        {products.isPending ? (
          <StatusCard kind="loading" title="Loading pieces…" />
        ) : products.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load pieces"
            detail={loadErrorDetail(products.error)}
            action={
              <button
                className="text-action"
                onClick={() => products.refetch()}
              >
                Try again
              </button>
            }
          />
        ) : products.data.length === 0 ? (
          <StatusCard
            kind="empty"
            title="No pieces match"
            detail="Try another craft or clear the filters."
            action={
              <button
                className="text-action"
                onClick={() =>
                  setParams(new URLSearchParams(), { replace: true })
                }
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="product-grid">
            {products.data.map((product) => {
              const saved = favorites.data?.has(product.id) ?? false
              return (
                <article className="product-card" key={product.id}>
                  <div className="product-image">
                    <img src={product.image_url ?? ""} alt={product.name} />
                    <IconButton
                      label={
                        saved
                          ? `Remove ${product.name} from saved`
                          : `Save ${product.name}`
                      }
                      icon={Heart}
                      active={saved}
                      onClick={() =>
                        toggleFavorite.mutate({ productId: product.id, saved })
                      }
                    />
                  </div>
                  <span>{product.stores.name}</span>
                  <h3>{product.name}</h3>
                  <strong>{peso(product.price)}</strong>
                  <Button
                    variant="secondary"
                    onClick={() => navigate(paths.product(product.id))}
                  >
                    View piece
                  </Button>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
