import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock3,
  Heart,
  Minus,
  MapPin,
  MessageCircle,
  PackageSearch,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
} from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { StatusCard } from "@/components/StatusCard"
import { loadErrorDetail } from "@/lib/errors"
import {
  useFavoriteIds,
  useProduct,
  useToggleFavorite,
} from "@/hooks/useProducts"
import { useStartConversation } from "@/hooks/useMessages"
import { useMyReservation, useReserve } from "@/hooks/useReservations"
import { peso, ratingText } from "@/lib/format"
import { shareLink } from "@/lib/share"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"
import { imageOr } from "@/lib/images"

type Product = NonNullable<ReturnType<typeof useProduct>["data"]>

/** Points a buyer earns for a passport stamp (see claim_stamp_for_user). */
const STAMP_POINTS = 140

export function ProductDetailScreen() {
  const navigate = useNavigate()
  const { productId } = useParams()
  const product = useProduct(productId)

  if (product.data) {
    return <ProductDetail key={product.data.id} product={product.data} />
  }
  return (
    <div className="screen scroll-screen">
      <ScreenHeader title="Piece" goBack={() => navigate(paths.explore)} />
      <main className="content">
        {product.isPending ? (
          <StatusCard kind="loading" title="Loading this piece…" />
        ) : product.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load this piece"
            detail={loadErrorDetail(product.error)}
            action={
              <button className="text-action" onClick={() => product.refetch()}>
                Try again
              </button>
            }
          />
        ) : (
          <StatusCard
            kind="empty"
            title="This piece is no longer listed"
            detail="The maker may have sold it or taken it down."
            action={
              <button
                className="text-action"
                onClick={() => navigate(paths.explore)}
              >
                Back to Explore
              </button>
            }
          />
        )}
      </main>
    </div>
  )
}

function ProductDetail({ product }: { product: Product }) {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const favorites = useFavoriteIds()
  const toggleFavorite = useToggleFavorite()
  const liked = favorites.data?.has(product.id) ?? false
  const [quantity, setQuantity] = useState(1)
  const reservation = useMyReservation(product.id)
  const reserve = useReserve()
  const startConversation = useStartConversation()
  const reserved = Boolean(reservation.data)
  const store = product.stores
  const soldOut = product.stock <= 0
  // Keep the chosen quantity valid if the seller lowers the stock.
  const shownQuantity = Math.max(
    1,
    Math.min(quantity, Math.max(product.stock, 1)),
  )

  const reviewsLabel =
    product.review_count === 0
      ? "No reviews yet"
      : `${ratingText(product.rating)} · ${product.review_count} ${
          product.review_count === 1 ? "review" : "reviews"
        }`

  return (
    <div className="screen scroll-screen product-detail-screen">
      <div className="product-detail-hero">
        <img
          src={imageOr(product.image_url)}
          alt={`${product.name}, handmade by ${store.name}`}
        />
        <div className="detail-hero-actions">
          <IconButton
            label="Back to products"
            icon={ArrowLeft}
            onClick={() => navigate(paths.explore)}
          />
          <div>
            <IconButton
              label={
                liked
                  ? `Remove ${product.name} from saved pieces`
                  : `Save ${product.name}`
              }
              icon={Heart}
              active={liked}
              onClick={() => {
                toggleFavorite.mutate({ productId: product.id, saved: liked })
                toast(
                  liked
                    ? "Removed from saved pieces"
                    : "Saved to your collection",
                )
              }}
            />
            <IconButton
              label={`Share ${product.name}`}
              icon={Share2}
              onClick={async () => {
                const result = await shareLink({
                  title: product.name,
                  text: `${product.name} by ${store.name} on Craft Trail`,
                  url: window.location.href,
                })
                if (result === "copied") toast("Link copied")
                else if (result === "failed") toast("Couldn’t share this link")
              }}
            />
          </div>
        </div>
        <div className="image-count">1 / 1</div>
      </div>

      <main className="product-detail-content">
        <div className="detail-eyebrow">
          <span>One-of-a-kind piece</span>
          <button
            className="review-link"
            onClick={() =>
              navigate(paths.reviewsFor({ productId: product.id }))
            }
          >
            <Star size={13} fill="currentColor" /> {reviewsLabel}
          </button>
        </div>
        <h1>{product.name}</h1>
        <div className="detail-price-row">
          <strong>{peso(product.price)}</strong>
          <span>{soldOut ? "Sold out" : `Only ${product.stock} left`}</span>
        </div>

        <button
          className="maker-detail"
          onClick={() => navigate(paths.exploreWith({ store: store.id }))}
        >
          <img src={imageOr(store.image_url ?? product.image_url)} alt="" />
          <span>
            <small>Handmade by</small>
            <strong>{store.name}</strong>
            <em>
              <MapPin size={12} /> {product.origin}
            </em>
          </span>
          {store.verification_status === "verified" ? (
            <span className="verified-maker">
              <Check size={12} /> Verified
            </span>
          ) : (
            <span />
          )}
          <ChevronRight size={18} />
        </button>

        <section className="piece-story">
          <span>Story of the piece</span>
          <h2>Made slowly, meant to last</h2>
          <p>{product.story}</p>
        </section>

        <div className="craft-facts">
          <div>
            <PackageSearch size={20} />
            <span>
              <small>Materials</small>
              <strong>{product.material}</strong>
            </span>
          </div>
          <div>
            <Clock3 size={20} />
            <span>
              <small>Availability</small>
              <strong>{product.lead_time}</strong>
            </span>
          </div>
          <div>
            <ShieldCheck size={20} />
            <span>
              <small>Craft Trail promise</small>
              <strong>Directly supports the maker</strong>
            </span>
          </div>
        </div>

        <div className="pickup-note">
          <Store size={20} />
          <div>
            <strong>Pick up from the maker</strong>
            <p>
              See the shop, meet the hands behind the piece, and earn{" "}
              {STAMP_POINTS} trail points.
            </p>
          </div>
        </div>

        <div className="detail-purchase">
          <div className="quantity-control" aria-label="Quantity">
            <button
              aria-label="Decrease quantity"
              onClick={() => setQuantity(Math.max(1, shownQuantity - 1))}
            >
              <Minus size={16} />
            </button>
            <span>{shownQuantity}</span>
            <button
              aria-label="Increase quantity"
              onClick={() =>
                setQuantity(Math.min(product.stock, shownQuantity + 1))
              }
            >
              <Plus size={16} />
            </button>
          </div>
          <Button
            icon={reserved ? Check : ShoppingBag}
            disabled={soldOut || reserved || reserve.isPending}
            onClick={() =>
              reserve.mutate(
                { productId: product.id, quantity: shownQuantity },
                {
                  onSuccess: () =>
                    toast(
                      `${shownQuantity} × ${product.name} reserved for pickup`,
                    ),
                  onError: (error) =>
                    toast(
                      (error as { code?: string }).code === "23514"
                        ? `Only ${product.stock} left. Choose a smaller quantity.`
                        : `Couldn’t reserve. ${loadErrorDetail(error)}`,
                    ),
                },
              )
            }
          >
            {reserved ? "Reserved" : "Reserve this piece"}
          </Button>
        </div>
        <button
          className="message-maker"
          disabled={startConversation.isPending}
          onClick={() =>
            startConversation.mutate(store.id, {
              onSuccess: (id) => navigate(paths.conversation(id)),
              onError: (error) =>
                toast(
                  (error as { code?: string }).code === "42501"
                    ? "This is your own store"
                    : `Couldn’t open the chat. ${loadErrorDetail(error)}`,
                ),
            })
          }
        >
          <MessageCircle size={17} /> Ask the maker a question
        </button>
      </main>
    </div>
  )
}
