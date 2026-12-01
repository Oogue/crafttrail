import { useState } from "react"
import { Navigate, useNavigate, useParams } from "react-router"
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
import { type ProductData } from "@/types"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function ProductDetailScreen() {
  const { productId } = useParams()
  const { products } = useAppState()
  const product = products.find((item) => item.id === productId)
  if (!product) return <Navigate to={paths.explore} replace />
  return <ProductDetail key={product.id} product={product} />
}

function ProductDetail({ product }: { product: ProductData }) {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const [liked, setLiked] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [reserved, setReserved] = useState(false)

  return (
    <div className="screen scroll-screen product-detail-screen">
      <div className="product-detail-hero">
        <img
          src={product.image}
          alt={`${product.name}, handmade by ${product.maker}`}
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
                setLiked(!liked)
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
              onClick={() => toast("Share link copied")}
            />
          </div>
        </div>
        <div className="image-count">1 / 3</div>
      </div>

      <main className="product-detail-content">
        <div className="detail-eyebrow">
          <span>One-of-a-kind piece</span>
          <button
            className="review-link"
            onClick={() => navigate(paths.reviews)}
          >
            <Star size={13} fill="currentColor" /> 4.9 · 28 reviews
          </button>
        </div>
        <h1>{product.name}</h1>
        <div className="detail-price-row">
          <strong>{product.price}</strong>
          <span>Only {product.stock} left</span>
        </div>

        <button
          className="maker-detail"
          onClick={() => toast(`${product.maker} maker profile opened`)}
        >
          <img src={product.image} alt="" />
          <span>
            <small>Handmade by</small>
            <strong>{product.maker}</strong>
            <em>
              <MapPin size={12} /> {product.location}
            </em>
          </span>
          <span className="verified-maker">
            <Check size={12} /> Verified
          </span>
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
              <strong>{product.leadTime}</strong>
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
              See the shop, meet the hands behind the piece, and earn 130 trail
              points.
            </p>
          </div>
        </div>

        <div className="detail-purchase">
          <div className="quantity-control" aria-label="Quantity">
            <button
              aria-label="Decrease quantity"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
            >
              <Minus size={16} />
            </button>
            <span>{quantity}</span>
            <button
              aria-label="Increase quantity"
              onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
            >
              <Plus size={16} />
            </button>
          </div>
          <Button
            icon={reserved ? Check : ShoppingBag}
            onClick={() => {
              setReserved(true)
              toast(`${quantity} × ${product.name} reserved for pickup`)
            }}
          >
            {reserved ? "Reserved" : "Reserve this piece"}
          </Button>
        </div>
        <button
          className="message-maker"
          onClick={() => navigate(paths.messages)}
        >
          <MessageCircle size={17} /> Ask the maker a question
        </button>
      </main>
    </div>
  )
}
