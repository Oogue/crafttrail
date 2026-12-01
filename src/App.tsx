import { useMemo, useState, type FormEvent, type ReactNode } from "react"
import {
  ArrowLeft,
  AlertTriangle,
  BadgeCheck,
  BarChart3,
  Bell,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Compass,
  Gift,
  Heart,
  Image,
  LayoutDashboard,
  Lightbulb,
  Minus,
  Map,
  MapPin,
  MessageCircle,
  Navigation,
  PackageSearch,
  Pencil,
  Plus,
  QrCode,
  Route,
  Search,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  ScanLine,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  TicketCheck,
  Trash2,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

type Screen = "map" | "passport" | "products" | "product-detail" | "search" | "profiler" | "itinerary" | "notifications" | "rewards" | "messages" | "reviews" | "events" | "suggestions" | "more" | "seller-dashboard" | "seller-products" | "seller-events" | "seller-messages" | "seller-profile" | "seller-qr"

type StoreData = {
  name: string
  place: string
  category: string
  distance: string
  rating: string
  image: string
  accent: string
}

type ProductData = {
  id: string
  name: string
  maker: string
  price: string
  image: string
  location: string
  material: string
  leadTime: string
  story: string
  stock: number
}

type EventData = {
  id: string
  title: string
  date: string
  displayDate: string
  time: string
  place: string
  image: string
  type: string
  spots: number
}

const images = {
  baskets:
    "https://images.unsplash.com/photo-1601330862030-1e08c703ac04?auto=format&fit=crop&w=900&q=82",
  hats: "https://images.unsplash.com/photo-1743485754062-b6ad79fd3278?auto=format&fit=crop&w=900&q=82",
  market:
    "https://images.unsplash.com/photo-1684853918829-b36d6b1e32e7?auto=format&fit=crop&w=900&q=82",
  pottery:
    "https://images.unsplash.com/photo-1711024068760-36c4128d7402?auto=format&fit=crop&w=900&q=82",
  potter:
    "https://images.unsplash.com/photo-1649960861744-6558ba6f752d?auto=format&fit=crop&w=900&q=82",
  textiles:
    "https://images.unsplash.com/photo-1658046351245-ff632705b7cf?auto=format&fit=crop&w=900&q=82",
}

const stores: StoreData[] = [
  {
    name: "Habi at Kultura",
    place: "Makati, Metro Manila",
    category: "Handwoven textiles",
    distance: "1.2 km",
    rating: "4.9",
    image: images.textiles,
    accent: "clay",
  },
  {
    name: "Likha Clay Studio",
    place: "Poblacion, Makati",
    category: "Handmade pottery",
    distance: "2.4 km",
    rating: "4.8",
    image: images.pottery,
    accent: "gold",
  },
  {
    name: "Tahanan Crafts",
    place: "Kapitolyo, Pasig",
    category: "Baskets & homeware",
    distance: "4.7 km",
    rating: "4.7",
    image: images.baskets,
    accent: "green",
  },
]

const products: ProductData[] = [
  {
    id: "inabel-runner",
    name: "Inabel Table Runner",
    maker: "Habi at Kultura",
    price: "₱1,280",
    image: images.textiles,
    location: "Bangar, La Union",
    material: "100% locally grown cotton",
    leadTime: "Ready for pickup in 2 days",
    story:
      "Woven on a traditional wooden loom by Aling Nena and her daughters, this runner carries the binakul pattern—an optical weave believed to ward off wandering spirits.",
    stock: 2,
  },
  {
    id: "burnay-set",
    name: "Burnay Breakfast Set",
    maker: "Likha Clay Studio",
    price: "₱890",
    image: images.pottery,
    location: "Vigan, Ilocos Sur",
    material: "High-fired local clay",
    leadTime: "Ready for pickup tomorrow",
    story:
      "A warm, everyday set shaped by hand from Vigan clay. Its natural ash glaze makes every cup and plate subtly different.",
    stock: 5,
  },
  {
    id: "rattan-basket",
    name: "Rattan Market Basket",
    maker: "Tahanan Crafts",
    price: "₱1,450",
    image: images.baskets,
    location: "Basey, Samar",
    material: "Wild rattan and nito vine",
    leadTime: "Made to order in 5–7 days",
    story:
      "A sturdy market companion woven by a small family workshop using rattan gathered responsibly from nearby forests.",
    stock: 2,
  },
  {
    id: "salakot-wall-piece",
    name: "Salakot Wall Piece",
    maker: "Amihan Studio",
    price: "₱980",
    image: images.hats,
    location: "San Fernando, Pampanga",
    material: "Bamboo, buri, and natural dye",
    leadTime: "Ready for pickup in 3 days",
    story:
      "A sculptural take on the traditional salakot, woven in natural fibers and finished with a hand-dyed clay border.",
    stock: 4,
  },
]

const initialEvents: EventData[] = [
  {
    id: "tnalak-demo",
    title: "T’nalak: A Living Weave",
    date: "2025-06-14",
    displayDate: "JUN 14",
    time: "2:00 PM",
    place: "Habi at Kultura",
    image: images.textiles,
    type: "Live demonstration",
    spots: 8,
  },
  {
    id: "burnay-workshop",
    title: "Shape Your Own Burnay",
    date: "2025-06-21",
    displayDate: "JUN 21",
    time: "2:00 PM",
    place: "Likha Clay Studio",
    image: images.potter,
    type: "Hands-on workshop",
    spots: 12,
  },
  {
    id: "makers-weekend",
    title: "Local Makers Weekend",
    date: "2025-06-28",
    displayDate: "JUN 28",
    time: "10:00 AM",
    place: "Ayala Triangle",
    image: images.market,
    type: "Craft fair",
    spots: 40,
  },
]

const featureItems: {
  screen: Screen
  label: string
  note: string
  icon: LucideIcon
}[] = [
  {
    screen: "profiler",
    label: "For you",
    note: "Personal picks",
    icon: Sparkles,
  },
  {
    screen: "messages",
    label: "Messages",
    note: "Talk to stores",
    icon: MessageCircle,
  },
  { screen: "reviews", label: "Reviews", note: "Share your visit", icon: Star },
  {
    screen: "events",
    label: "Local events",
    note: "Learn & gather",
    icon: CalendarDays,
  },
  {
    screen: "suggestions",
    label: "Suggest a feature",
    note: "Help us grow",
    icon: Lightbulb,
  },
]

function Button({
  children,
  onClick,
  variant = "primary",
  icon: Icon,
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode
  onClick?: () => void
  variant?: "primary" | "secondary" | "ghost" | "light"
  icon?: LucideIcon
  type?: "button" | "submit"
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type={type}
      className={`button button-${variant} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon size={17} strokeWidth={2.2} />}
      <span>{children}</span>
    </button>
  )
}

function IconButton({
  label,
  icon: Icon,
  onClick,
  active = false,
}: {
  label: string
  icon: LucideIcon
  onClick?: () => void
  active?: boolean
}) {
  return (
    <button
      className={`icon-button ${active ? "active" : ""}`}
      onClick={onClick}
      aria-label={label}
    >
      <Icon size={20} strokeWidth={2.1} />
    </button>
  )
}

function Chip({
  children,
  active,
  onClick,
}: {
  children: ReactNode
  active?: boolean
  onClick?: () => void
}) {
  return (
    <button className={`chip ${active ? "active" : ""}`} onClick={onClick}>
      {children}
    </button>
  )
}

function ScreenHeader({
  title,
  subtitle,
  goBack,
  action,
}: {
  title: string
  subtitle?: string
  goBack: () => void
  action?: ReactNode
}) {
  return (
    <header className="screen-header">
      <div className="header-row">
        <IconButton label="Go back" icon={ArrowLeft} onClick={goBack} />
        <div className="header-copy">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="header-action">{action}</div>
      </div>
    </header>
  )
}

function SectionTitle({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string
  title: string
  action?: ReactNode
}) {
  return (
    <div className="section-title">
      <div>
        {eyebrow && <span>{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  )
}

function BottomNav({
  screen,
  navigate,
}: {
  screen: Screen
  navigate: (screen: Screen) => void
}) {
  const items: { label: string; screen: Screen; icon: LucideIcon }[] = [
    { label: "Map", screen: "map", icon: Map },
    { label: "Passport", screen: "passport", icon: QrCode },
    { label: "Explore", screen: "products", icon: Compass },
    { label: "Plan", screen: "itinerary", icon: Route },
    { label: "More", screen: "more", icon: CircleUserRound },
  ]
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      {items.map((item) => {
        const active =
          item.screen === screen ||
          (item.screen === "products" && screen === "product-detail") ||
          (item.screen === "more" &&
            [
              "profiler",
              "messages",
              "reviews",
              "events",
              "suggestions",
            ].includes(screen))
        return (
          <button
            key={item.screen}
            className={active ? "active" : ""}
            onClick={() => navigate(item.screen)}
          >
            <item.icon size={21} strokeWidth={active ? 2.5 : 1.9} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

function SellerBottomNav({
  screen,
  navigate,
}: {
  screen: Screen
  navigate: (screen: Screen) => void
}) {
  const items: { label: string; screen: Screen; icon: LucideIcon }[] = [
    { label: "Dashboard", screen: "seller-dashboard", icon: LayoutDashboard },
    { label: "Products", screen: "seller-products", icon: ShoppingBag },
    { label: "Events", screen: "seller-events", icon: CalendarDays },
    { label: "Messages", screen: "seller-messages", icon: MessageCircle },
    { label: "Profile", screen: "seller-profile", icon: UserRound },
  ]
  return (
    <nav
      className="bottom-nav seller-bottom-nav"
      aria-label="Seller navigation"
    >
      {items.map((item) => {
        const active =
          item.screen === screen ||
          (item.screen === "seller-profile" && screen === "seller-qr")
        return (
          <button
            key={item.screen}
            className={active ? "active" : ""}
            onClick={() => navigate(item.screen)}
          >
            <item.icon size={21} strokeWidth={active ? 2.5 : 1.9} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

function StoreCard({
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
      <img src={store.image} alt={`${store.category} at ${store.name}`} />
      <div className="store-card-body">
        <div className="verified">
          <Check size={11} /> Verified maker
        </div>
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

function MapScreen({
  navigate,
  toast,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
}) {
  const [selected, setSelected] = useState(0)
  return (
    <div className="screen map-screen">
      <div className="map-top">
        <div className="brand-line">
          <div className="brand-mark">CT</div>
          <div>
            <span>Craft Trail</span>
            <p>Discover what’s made nearby</p>
          </div>
          <IconButton
            label="Notifications"
            icon={Bell}
            onClick={() => navigate("notifications")}
          />
        </div>
        <button className="search-bar" onClick={() => navigate("search")}>
          <Search size={19} />
          <span>Search shops, crafts, or places</span>
          <SlidersHorizontal size={18} />
        </button>
        <div className="chip-row">
          <Chip active>All crafts</Chip>
          <Chip>Textiles</Chip>
          <Chip>Pottery</Chip>
          <Chip>Homeware</Chip>
        </div>
      </div>

      <div
        className="map-canvas"
        aria-label="Map showing craft stores around Makati"
      >
        <div className="map-label label-bgc">BGC</div>
        <div className="map-label label-makati">MAKATI</div>
        <div className="map-label label-pasig">PASIG</div>
        <div className="river" />
        <div className="road road-one" />
        <div className="road road-two" />
        <div className="road road-three" />
        {stores.map((store, index) => (
          <button
            key={store.name}
            className={`map-pin pin-${index + 1} ${
              selected === index ? "selected" : ""
            }`}
            onClick={() => setSelected(index)}
            aria-label={`Select ${store.name}`}
          >
            <Store size={18} />
          </button>
        ))}
        <button
          className="current-location"
          onClick={() => toast("Map centered on your location")}
        >
          <Navigation size={18} fill="currentColor" />
        </button>
      </div>

      <div className="map-preview">
        <StoreCard
          store={stores[selected]}
          compact
          onSelect={() => navigate("products")}
        />
        <Button
          icon={Navigation}
          onClick={() =>
            toast(`Directions started to ${stores[selected].name}`)
          }
        >
          Directions
        </Button>
      </div>
    </div>
  )
}

function PassportScreen({
  navigate,
  toast,
  points,
  stamps,
  scanned,
  onScan,
  openRewards,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
  points: number
  stamps: number
  scanned: boolean
  onScan: () => void
  openRewards: () => void
}) {
  const scan = () => {
    if (!scanned) onScan()
  }
  return (
    <div className="screen scroll-screen">
      <div className="passport-hero pattern">
        <div className="brand-line light">
          <div>
            <span>My Craft Passport</span>
            <p>One visit, one story</p>
          </div>
          <IconButton label="View rewards" icon={Gift} onClick={openRewards} />
        </div>
        <div className="points-card">
          <div>
            <small>Your trail points</small>
            <strong>{points.toLocaleString()}</strong>
          </div>
          <div className="level-badge">Habì Explorer</div>
        </div>
      </div>
      <main className="content passport-content">
        <button
          className={`scanner-card ${scanned ? "scanned" : ""}`}
          onClick={scan}
        >
          <div className="scan-corners">
            <QrCode size={58} />
          </div>
          <strong>
            {scanned ? "Passport stamp added!" : "Scan a maker QR"}
          </strong>
          <span>
            {scanned
              ? "+140 points · Habi at Kultura"
              : "Discover its maker, materials, and story"}
          </span>
          <div className="scan-cta">
            {scanned ? <Check size={18} /> : <Camera size={18} />}{" "}
            {scanned ? "Scanned" : "Open camera"}
          </div>
        </button>
        {scanned && (
          <article className="maker-story">
            <img
              src={images.textiles}
              alt="Colorful handwoven textile detail"
            />
            <div>
              <span>Meet the maker</span>
              <h3>Aling Nena’s Inabel</h3>
              <p>
                Woven in Ilocos on a traditional wooden loom, carrying a craft
                taught through four generations.
              </p>
            </div>
          </article>
        )}
        <SectionTitle
          eyebrow="Your collection"
          title="Trail stamps"
          action={<span className="count">{stamps} of 12</span>}
        />
        <div className="stamp-grid">
          {["Inabel", "Burnay", "Rattan", "Capiz", "T’nalak", "Habi"].map(
            (stamp, index) => (
              <div
                className={`stamp ${index >= stamps ? "locked" : ""}`}
                key={stamp}
              >
                <div>
                  {index >= stamps ? <MapPin size={22} /> : stamp.slice(0, 1)}
                </div>
                <span>{stamp}</span>
              </div>
            ),
          )}
        </div>
      </main>
    </div>
  )
}

function ProductsScreen({
  navigate,
  selectProduct,
  products,
  toast,
}: {
  navigate: (s: Screen) => void
  selectProduct: (product: ProductData) => void
  products: ProductData[]
  toast: (m: string) => void
}) {
  const [liked, setLiked] = useState<string[]>([])
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Explore local craft"
        subtitle="Made by hands, rooted in place"
        goBack={() => navigate("map")}
        action={
          <IconButton
            label="Search and filter"
            icon={Search}
            onClick={() => navigate("search")}
          />
        }
      />
      <main className="content">
        <div className="feature-banner">
          <img
            src={images.market}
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
          <Chip active>For you</Chip>
          <Chip>Textiles</Chip>
          <Chip>Pottery</Chip>
          <Chip>Gifts</Chip>
        </div>
        <SectionTitle
          title="Thoughtfully made"
          action={
            <button className="text-action" onClick={() => navigate("search")}>
              Filter
            </button>
          }
        />
        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.name}>
              <div className="product-image">
                <img src={product.image} alt={product.name} />
                <IconButton
                  label={`Save ${product.name}`}
                  icon={Heart}
                  active={liked.includes(product.name)}
                  onClick={() =>
                    setLiked((items) =>
                      items.includes(product.name)
                        ? items.filter((item) => item !== product.name)
                        : [...items, product.name],
                    )
                  }
                />
              </div>
              <span>{product.maker}</span>
              <h3>{product.name}</h3>
              <strong>{product.price}</strong>
              <Button
                variant="secondary"
                onClick={() => selectProduct(product)}
              >
                View piece
              </Button>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}

function ProductDetailScreen({
  product,
  navigate,
  toast,
}: {
  product: ProductData
  navigate: (s: Screen) => void
  toast: (m: string) => void
}) {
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
            onClick={() => navigate("products")}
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
          <button className="review-link" onClick={() => navigate("reviews")}>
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
        <button className="message-maker" onClick={() => navigate("messages")}>
          <MessageCircle size={17} /> Ask the maker a question
        </button>
      </main>
    </div>
  )
}

function SearchScreen({ navigate }: { navigate: (s: Screen) => void }) {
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
        goBack={() => navigate("map")}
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
              onSelect={() => navigate("products")}
            />
          ))}
        </div>
      </main>
    </div>
  )
}

function ProfilerScreen({
  navigate,
  toast,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
}) {
  const [step, setStep] = useState(0)
  const [picks, setPicks] = useState<string[]>(["Textiles", "Homeware"])
  const choices = [
    "Textiles",
    "Pottery",
    "Homeware",
    "Jewelry",
    "Woodcraft",
    "Natural fibers",
  ]
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Your craft compass"
        subtitle="Personalize your trail"
        goBack={() => navigate("map")}
        action={<Sparkles size={22} />}
      />
      <main className="content">
        <div className="ai-card pattern">
          <Sparkles size={24} />
          <span>Craft Trail AI</span>
          <h2>
            {step === 0
              ? "What catches your eye?"
              : "Your trail is ready, Mara"}
          </h2>
          <p>
            {step === 0
              ? "Choose a few interests. We’ll match you with makers, pieces, and places."
              : "Based on slow-made homeware, heritage stories, and weekend travel."}
          </p>
        </div>
        {step === 0 ? (
          <>
            <div className="choice-grid">
              {choices.map((choice) => (
                <button
                  key={choice}
                  className={picks.includes(choice) ? "selected" : ""}
                  onClick={() =>
                    setPicks((current) =>
                      current.includes(choice)
                        ? current.filter((item) => item !== choice)
                        : [...current, choice],
                    )
                  }
                >
                  <span>{choice.slice(0, 1)}</span>
                  {choice}
                  {picks.includes(choice) && <Check size={16} />}
                </button>
              ))}
            </div>
            <SectionTitle title="Your shopping style" />
            <div className="option-stack">
              <label>
                <input type="radio" name="style" defaultChecked />
                <span>
                  <strong>Story-first</strong>
                  <small>I value origin and tradition</small>
                </span>
              </label>
              <label>
                <input type="radio" name="style" />
                <span>
                  <strong>Design-first</strong>
                  <small>I look for a distinct aesthetic</small>
                </span>
              </label>
            </div>
            <Button className="full" icon={Sparkles} onClick={() => setStep(1)}>
              Build my recommendations
            </Button>
          </>
        ) : (
          <>
            <SectionTitle eyebrow="96% match" title="Your top recommendation" />
            <StoreCard
              store={stores[0]}
              onSelect={() => navigate("products")}
            />
            <div className="recommend-reasons">
              <span>Why this match</span>
              <p>Heritage textiles · Woman-led · Small batches · 1.2 km away</p>
            </div>
            <Button
              className="full"
              icon={Route}
              onClick={() => {
                toast("Personal trail added to your itinerary")
                navigate("itinerary")
              }}
            >
              Add to my trail
            </Button>
          </>
        )}
      </main>
    </div>
  )
}

function ItineraryScreen({
  navigate,
  toast,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
}) {
  const [stops, setStops] = useState(stores.slice(0, 2))
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Saturday craft trail"
        subtitle={`${stops.length} stops · 3 hr 20 min`}
        goBack={() => navigate("map")}
        action={
          <IconButton
            label="Add stop"
            icon={Plus}
            onClick={() => stops.length < 3 && setStops(stores)}
          />
        }
      />
      <main className="content">
        <div className="route-map">
          <div className="route-line" />
          <span className="route-dot start">1</span>
          <span className="route-dot middle">2</span>
          {stops.length === 3 && <span className="route-dot end">3</span>}
          <div className="route-place">Makati</div>
          <div className="route-time">22 min total travel</div>
        </div>
        <div className="day-strip">
          <button>
            <ChevronDown size={16} /> Sat, June 14
          </button>
          <span>Start at 10:00 AM</span>
        </div>
        <div className="itinerary-list">
          {stops.map((store, index) => (
            <article key={store.name}>
              <div className="stop-number">{index + 1}</div>
              <img src={store.image} alt="" />
              <div>
                <span>
                  {index === 0
                    ? "10:00 AM"
                    : index === 1
                      ? "11:30 AM"
                      : "1:00 PM"}
                </span>
                <h3>{store.name}</h3>
                <p>
                  {store.category} · {store.distance}
                </p>
              </div>
              <IconButton
                label={`Remove ${store.name}`}
                icon={Trash2}
                onClick={() =>
                  setStops((items) =>
                    items.filter((item) => item.name !== store.name),
                  )
                }
              />
            </article>
          ))}
        </div>
        {stops.length < 3 && (
          <button className="add-stop" onClick={() => setStops(stores)}>
            <Plus size={19} /> Add recommended stop
          </button>
        )}
        <div className="impact-note">
          <Users size={21} />
          <div>
            <strong>
              Your trail supports {stops.length} local maker families
            </strong>
            <span>Estimated direct local spend: ₱2,100</span>
          </div>
        </div>
        <Button
          className="full"
          icon={Navigation}
          onClick={() => toast("Route started — first stop is Habi at Kultura")}
        >
          Start this trail
        </Button>
      </main>
    </div>
  )
}

function NotificationsScreen({ navigate }: { navigate: (s: Screen) => void }) {
  const [enabled, setEnabled] = useState(true)
  const alerts = [
    {
      icon: MapPin,
      tone: "green",
      title: "A verified maker is nearby",
      text: "Habi at Kultura is a 5-minute walk away.",
      time: "Now",
    },
    {
      icon: Gift,
      tone: "gold",
      title: "Double points this weekend",
      text: "Visit any Quezon City craft partner.",
      time: "2h",
    },
    {
      icon: CalendarDays,
      tone: "clay",
      title: "T’nalak weaving demo",
      text: "Few seats left for Saturday at The Alley.",
      time: "Yesterday",
    },
  ]
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Around you"
        subtitle="Timely craft discoveries"
        goBack={() => navigate("more")}
        action={<Settings2 size={21} />}
      />
      <main className="content">
        <label className="location-permission">
          <div>
            <Navigation size={21} />
            <span>
              <strong>Location alerts</strong>
              <small>Only when there’s something worthwhile</small>
            </span>
          </div>
          <input
            type="checkbox"
            checked={enabled}
            onChange={() => setEnabled(!enabled)}
          />
        </label>
        <SectionTitle eyebrow="Today" title="Your nearby updates" />
        <div className="notification-list">
          {alerts.map((alert) => (
            <article key={alert.title}>
              <div className={`notification-icon ${alert.tone}`}>
                <alert.icon size={20} />
              </div>
              <div>
                <h3>{alert.title}</h3>
                <p>{alert.text}</p>
                <span>{alert.time}</span>
              </div>
              <ChevronRight size={18} />
            </article>
          ))}
        </div>
        <div className="quiet-card">
          <Bell size={20} />
          <div>
            <strong>Quiet by design</strong>
            <p>We group alerts and never send more than two a day.</p>
          </div>
        </div>
      </main>
    </div>
  )
}

function RewardsScreen({
  navigate,
  toast,
  points,
  setPoints,
  backTo,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
  points: number
  setPoints: (points: number) => void
  backTo: "passport" | "more"
}) {
  const [redeemed, setRedeemed] = useState<string[]>([])
  const perks = [
    {
      points: 500,
      title: "₱100 off any craft",
      note: "At participating stores",
    },
    {
      points: 800,
      title: "Free workshop seat",
      note: "Selected community classes",
    },
    {
      points: 1200,
      title: "Artisan gift wrap",
      note: "Handmade paper and twine",
    },
  ]
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Rewards"
        subtitle="Good visits go further"
        goBack={() => navigate(backTo)}
        action={<TicketCheck size={22} />}
      />
      <main className="content">
        <div className="reward-balance pattern">
          <small>Available balance</small>
          <strong>{points.toLocaleString()}</strong>
          <span>trail points</span>
          <div className="progress-track">
            <i style={{ width: `${Math.min(100, (points / 1500) * 100)}%` }} />
          </div>
          <p>{Math.max(0, 1500 - points)} points until your next bonus stamp</p>
        </div>
        <SectionTitle eyebrow="Your perks" title="Redeem something special" />
        <div className="perk-list">
          {perks.map((perk) => (
            <article key={perk.title}>
              <div className="perk-cost">
                <Gift size={19} />
                <strong>{perk.points}</strong>
                <span>pts</span>
              </div>
              <div>
                <h3>{perk.title}</h3>
                <p>{perk.note}</p>
              </div>
              <Button
                variant={redeemed.includes(perk.title) ? "ghost" : "secondary"}
                disabled={redeemed.includes(perk.title) || points < perk.points}
                onClick={() => {
                  setRedeemed([...redeemed, perk.title])
                  setPoints(points - perk.points)
                  toast(`${perk.title} added to your wallet`)
                }}
              >
                {redeemed.includes(perk.title) ? "Claimed" : "Redeem"}
              </Button>
            </article>
          ))}
        </div>
        <div className="earn-card">
          <span>Earn more</span>
          <h3>Visit 2 new stores this month</h3>
          <p>Get a 300-point explorer bonus.</p>
          <div className="mini-progress">
            <i />
          </div>
          <small>1 of 2 visits complete</small>
        </div>
      </main>
    </div>
  )
}

function MessagesScreen({
  navigate,
  seller = false,
}: {
  navigate: (s: Screen) => void
  seller?: boolean
}) {
  const [selected, setSelected] = useState(false)
  const [message, setMessage] = useState("")
  const [sent, setSent] = useState<string[]>([])
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!message.trim()) return
    setSent([...sent, message])
    setMessage("")
  }
  if (!selected)
    return (
      <div className="screen scroll-screen">
        <ScreenHeader
          title={seller ? "Customer messages" : "Messages"}
          subtitle={
            seller ? "Reply as Habi at Kultura" : "Chat directly with makers"
          }
          goBack={() => navigate(seller ? "seller-dashboard" : "more")}
          action={<MessageCircle size={22} />}
        />
        <main className="content">
          <label className="input-field search-input">
            <Search size={18} />
            <input placeholder="Search conversations" />
          </label>
          <div className="conversation-list">
            <button onClick={() => setSelected(true)}>
              <img src={images.textiles} alt="" />
              <div>
                <div>
                  <strong>{seller ? "Mara Santos" : "Habi at Kultura"}</strong>
                  <span>10:42 AM</span>
                </div>
                <p>
                  {seller
                    ? "Is the blue Inabel table runner still available?"
                    : "Yes, we can reserve the blue Inabel runner..."}
                </p>
              </div>
              <i>2</i>
            </button>
            <button onClick={() => setSelected(true)}>
              <img src={images.pottery} alt="" />
              <div>
                <div>
                  <strong>
                    {seller ? "Paolo Reyes" : "Likha Clay Studio"}
                  </strong>
                  <span>Yesterday</span>
                </div>
                <p>
                  {seller
                    ? "Can I still join Saturday’s weaving demo?"
                    : "Your workshop booking is confirmed."}
                </p>
              </div>
            </button>
          </div>
          <div className="message-tip">
            <Store size={21} />
            <p>
              {seller
                ? "Quick, thoughtful replies help customers feel connected to your craft."
                : "Your conversations directly support independent local stores. Most reply within a few hours."}
            </p>
          </div>
        </main>
      </div>
    )
  return (
    <div className="screen chat-screen">
      <ScreenHeader
        title={seller ? "Mara Santos" : "Habi at Kultura"}
        subtitle={
          seller
            ? "Asking about Inabel Table Runner"
            : "Usually replies within 1 hour"
        }
        goBack={() => setSelected(false)}
        action={<img className="chat-avatar" src={images.textiles} alt="" />}
      />
      <div className="chat-body">
        <div className="date-pill">Today</div>
        <div className={`bubble ${seller ? "mine" : "theirs"}`}>
          Kumusta! How can we help with your craft search?
        </div>
        <div className={`bubble ${seller ? "theirs" : "mine"}`}>
          Hi! Is the blue Inabel table runner still available?
        </div>
        <div className={`bubble ${seller ? "mine" : "theirs"}`}>
          Yes, we can reserve it until Saturday. Each piece is woven by Aling
          Nena in Ilocos.
        </div>
        {sent.map((item, i) => (
          <div className={`bubble ${seller ? "mine" : "mine"}`} key={i}>
            {item}
          </div>
        ))}
      </div>
      <form className="message-form" onSubmit={submit}>
        <button
          type="button"
          onClick={() => navigate(seller ? "seller-products" : "products")}
        >
          <Plus size={20} />
        </button>
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a message"
        />
        <button type="submit" aria-label="Send message">
          <Send size={19} />
        </button>
      </form>
    </div>
  )
}

function ReviewsScreen({
  navigate,
  toast,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
}) {
  const [rating, setRating] = useState(0)
  const [review, setReview] = useState("")
  const [submitted, setSubmitted] = useState(false)
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Share your visit"
        subtitle="Help the craft community grow"
        goBack={() => navigate("more")}
      />
      <main className="content">
        {submitted ? (
          <div className="success-state">
            <div>
              <Check size={34} />
            </div>
            <h2>Salamat for sharing!</h2>
            <p>Your review helps thoughtful shoppers discover local makers.</p>
            <Button onClick={() => navigate("more")}>Done</Button>
          </div>
        ) : (
          <>
            <article className="review-store">
              <img src={images.textiles} alt="" />
              <div>
                <span>Reviewing</span>
                <h3>Habi at Kultura</h3>
                <p>Visited today · Makati</p>
              </div>
            </article>
            <div className="rating-block">
              <h2>How was your experience?</h2>
              <div>
                {[1, 2, 3, 4, 5].map((value) => (
                  <button onClick={() => setRating(value)} key={value}>
                    <Star
                      size={32}
                      fill={value <= rating ? "currentColor" : "none"}
                    />
                  </button>
                ))}
              </div>
              <span>
                {rating === 5
                  ? "Wonderful!"
                  : rating
                    ? "Thanks for rating"
                    : "Tap a star to rate"}
              </span>
            </div>
            <label className="textarea-field">
              <span>Tell us about your visit</span>
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="What stood out? What did you discover?"
              />
              <small>{review.length}/300</small>
            </label>
            <button
              className="photo-add"
              onClick={() => toast("Photo picker simulated")}
            >
              <Camera size={21} />
              <span>
                <strong>Add photos</strong>
                <small>Show the craft and store, not people</small>
              </span>
              <Plus size={18} />
            </button>
            <Button
              className="full"
              disabled={!rating || review.length < 10}
              onClick={() => setSubmitted(true)}
            >
              Publish review
            </Button>
          </>
        )}
      </main>
    </div>
  )
}

function EventsScreen({
  navigate,
  toast,
  events,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
  events: EventData[]
}) {
  const [booked, setBooked] = useState<string[]>([])
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Gather & learn"
        subtitle="Craft events around the city"
        goBack={() => navigate("more")}
        action={<CalendarDays size={22} />}
      />
      <main className="content">
        <div className="chip-row">
          <Chip active>All events</Chip>
          <Chip>Workshops</Chip>
          <Chip>Fairs</Chip>
        </div>
        <div className="event-list">
          {events.map((event) => (
            <article key={event.title}>
              <div className="event-image">
                <img src={event.image} alt={event.title} />
                <span>{event.displayDate}</span>
              </div>
              <div className="event-body">
                <span>{event.type}</span>
                <h3>{event.title}</h3>
                <p>
                  <MapPin size={14} /> {event.place}
                </p>
                <p>
                  <Clock3 size={14} /> {event.time} · {event.spots} spots
                </p>
                <Button
                  variant={booked.includes(event.title) ? "ghost" : "secondary"}
                  onClick={() => {
                    setBooked([...booked, event.title])
                    toast(`You’re going to ${event.title}`)
                  }}
                >
                  {booked.includes(event.title) ? "Saved" : "Save my spot"}
                </Button>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}

function SuggestionsScreen({ navigate }: { navigate: (s: Screen) => void }) {
  const [submitted, setSubmitted] = useState(false)
  const [idea, setIdea] = useState("")
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Help shape Craft Trail"
        subtitle="Every good trail starts with an idea"
        goBack={() => navigate("more")}
      />
      <main className="content">
        {submitted ? (
          <div className="success-state">
            <div>
              <Lightbulb size={34} />
            </div>
            <h2>Your idea is on the trail</h2>
            <p>
              Thanks, Mara. Our small team reads every suggestion and may follow
              up with you.
            </p>
            <Button onClick={() => navigate("more")}>Back to profile</Button>
          </div>
        ) : (
          <>
            <div className="suggestion-intro pattern">
              <Lightbulb size={26} />
              <h2>What should we make better?</h2>
              <p>
                Tell us about a feature, place, or experience you’d love to see.
              </p>
            </div>
            <label className="select-field">
              <span>Type of idea</span>
              <select defaultValue="feature">
                <option value="feature">New feature</option>
                <option value="store">Suggest a craft store</option>
                <option value="improve">Improve an experience</option>
              </select>
              <ChevronDown size={17} />
            </label>
            <label className="textarea-field">
              <span>Your idea</span>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="I wish Craft Trail could..."
              />
              <small>{idea.length}/500</small>
            </label>
            <label className="input-label">
              <span>Give it a short title</span>
              <input placeholder="e.g. Group craft trails" />
            </label>
            <label className="toggle-row standalone">
              <span>
                <strong>Contact me about this idea</strong>
                <small>We may ask a follow-up question</small>
              </span>
              <input type="checkbox" defaultChecked />
            </label>
            <Button
              className="full"
              icon={Send}
              disabled={idea.length < 10}
              onClick={() => setSubmitted(true)}
            >
              Send suggestion
            </Button>
          </>
        )}
      </main>
    </div>
  )
}

function MoreScreen({
  navigate,
  points,
  stamps,
  openRewards,
  switchToSeller,
  toast,
}: {
  navigate: (s: Screen) => void
  points: number
  stamps: number
  openRewards: () => void
  switchToSeller: () => void
  toast: (message: string) => void
}) {
  return (
    <div className="screen scroll-screen">
      <div className="profile-top pattern">
        <div className="profile-avatar">M</div>
        <div>
          <span>Mabuhay,</span>
          <h1>Mara Santos</h1>
          <p>Habì Explorer · {stamps} stamps</p>
        </div>
        <IconButton
          label="Profile settings"
          icon={Settings2}
          onClick={() => toast("Profile settings opened")}
        />
      </div>
      <main className="content more-content">
        <button className="profile-reward" onClick={openRewards}>
          <div>
            <small>Trail points</small>
            <strong>{points.toLocaleString()}</strong>
          </div>
          <span>
            View rewards <ChevronRight size={16} />
          </span>
        </button>
        <button className="seller-switch-card" onClick={switchToSeller}>
          <div className="feature-icon">
            <Store size={21} />
          </div>
          <div>
            <strong>Switch to seller view</strong>
            <span>Manage Habi at Kultura</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <SectionTitle eyebrow="Your Craft Trail" title="Explore more" />
        <div className="feature-list">
          {featureItems.map((item) => (
            <button key={item.screen} onClick={() => navigate(item.screen)}>
              <div className="feature-icon">
                <item.icon size={21} />
              </div>
              <div>
                <strong>{item.label}</strong>
                <span>{item.note}</span>
              </div>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
        <div className="community-note">
          <span>Gawang lokal, kuwentong atin.</span>
          <p>Every trail helps Filipino craft communities thrive.</p>
        </div>
      </main>
    </div>
  )
}

function SellerDashboard({
  navigate,
  products,
  verification,
  setVerification,
  toast,
}: {
  navigate: (s: Screen) => void
  products: ProductData[]
  verification: "Not submitted" | "Pending review" | "Verified"
  setVerification: (
    status: "Not submitted" | "Pending review" | "Verified",
  ) => void
  toast: (message: string) => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [makerName, setMakerName] = useState("")
  const [madeIn, setMadeIn] = useState("")
  const [photoAdded, setPhotoAdded] = useState(false)
  const lowStock = products.find((product) => product.id === "inabel-runner")
  const traffic = [38, 52, 45, 68, 61, 88, 72]

  const submitDetails = (event: FormEvent) => {
    event.preventDefault()
    if (!makerName.trim() || !madeIn.trim() || !photoAdded) return
    setVerification("Pending review")
    setShowForm(false)
    toast("Maker details submitted for review")
  }

  return (
    <div className="screen scroll-screen">
      <div className="seller-hero pattern">
        <div>
          <span>Seller dashboard</span>
          <h1>Habi at Kultura</h1>
          <p>Welcome back, Charo Valdez</p>
        </div>
        <IconButton
          label="Open store QR"
          icon={QrCode}
          onClick={() => navigate("seller-qr")}
        />
      </div>
      <main className="content seller-content">
        <SectionTitle eyebrow="This week" title="Your store at a glance" />
        <div className="seller-stat-grid">
          <article>
            <Store size={18} />
            <strong>48</strong>
            <span>Store visits</span>
            <small>+12%</small>
          </article>
          <article>
            <ScanLine size={18} />
            <strong>31</strong>
            <span>Passport scans</span>
          </article>
          <article>
            <Gift size={18} />
            <strong>420</strong>
            <span>Points redeemed</span>
          </article>
          <article>
            <Star size={18} />
            <strong>3</strong>
            <span>New reviews</span>
          </article>
          <article>
            <MessageCircle size={18} />
            <strong>2</strong>
            <span>Unread messages</span>
          </article>
        </div>

        <article className="traffic-card">
          <div>
            <span>
              <BarChart3 size={18} /> Foot traffic
            </span>
            <strong>7 days</strong>
          </div>
          <div className="traffic-bars">
            {traffic.map((height, index) => (
              <span key={index}>
                <i style={{ height: `${height}%` }} />
                <small>{["M", "T", "W", "T", "F", "S", "S"][index]}</small>
              </span>
            ))}
          </div>
        </article>

        {lowStock && (
          <button
            className="low-stock-card"
            onClick={() => navigate("seller-products")}
          >
            <AlertTriangle size={20} />
            <span>
              <strong>Low-stock alert</strong>
              <small>
                {lowStock.name} · {lowStock.stock} left
              </small>
            </span>
            <ChevronRight size={18} />
          </button>
        )}

        <article
          className={`verification-card ${
            verification === "Verified" ? "verified-status" : ""
          }`}
        >
          <div className="verification-heading">
            <BadgeCheck size={22} />
            <div>
              <span>Verified maker status</span>
              <h3>{verification}</h3>
            </div>
          </div>
          <p>
            {verification === "Not submitted"
              ? "Share your workshop details so customers can trust the hands behind each piece."
              : verification === "Pending review"
                ? "Your details are with the Craft Trail team. Reviews usually take 2–3 days."
                : "Customers can see that your workshop and craft practice are verified."}
          </p>
          {verification === "Not submitted" && !showForm && (
            <Button variant="secondary" onClick={() => setShowForm(true)}>
              Submit maker details
            </Button>
          )}
          {showForm && (
            <form className="seller-form compact-form" onSubmit={submitDetails}>
              <label>
                <span>Maker name</span>
                <input
                  value={makerName}
                  onChange={(e) => setMakerName(e.target.value)}
                  placeholder="e.g. Charo Valdez"
                />
              </label>
              <label>
                <span>Where it is made</span>
                <input
                  value={madeIn}
                  onChange={(e) => setMadeIn(e.target.value)}
                  placeholder="City or province"
                />
              </label>
              <button
                type="button"
                className={`photo-add ${photoAdded ? "selected" : ""}`}
                onClick={() => setPhotoAdded(true)}
              >
                <Camera size={20} />
                <span>
                  <strong>
                    {photoAdded ? "Workshop photo added" : "Add workshop photo"}
                  </strong>
                  <small>Show your workspace and tools</small>
                </span>
                {photoAdded ? <Check size={18} /> : <Plus size={18} />}
              </button>
              <div className="form-actions">
                <Button variant="ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!makerName.trim() || !madeIn.trim() || !photoAdded}
                >
                  Submit for review
                </Button>
              </div>
            </form>
          )}
          {verification === "Pending review" && (
            <Button
              variant="ghost"
              onClick={() => {
                setVerification("Verified")
                toast("Maker status verified")
              }}
            >
              Complete demo review
            </Button>
          )}
        </article>
      </main>
    </div>
  )
}

function SellerProductsScreen({
  navigate,
  products,
  setProducts,
  toast,
}: {
  navigate: (screen: Screen) => void
  products: ProductData[]
  setProducts: (products: ProductData[]) => void
  toast: (message: string) => void
}) {
  const sellerProducts = products.filter(
    (product) => product.maker === "Habi at Kultura",
  )
  const emptyForm = { name: "", price: "", stock: "", material: "", story: "" }
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [photoAdded, setPhotoAdded] = useState(false)

  const openAdd = () => {
    setForm(emptyForm)
    setEditingId(null)
    setPhotoAdded(false)
    setShowForm(true)
  }
  const openEdit = (product: ProductData) => {
    setForm({
      name: product.name,
      price: product.price.replace(/\D/g, ""),
      stock: String(product.stock),
      material: product.material,
      story: product.story,
    })
    setEditingId(product.id)
    setPhotoAdded(true)
    setShowForm(true)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (
      !form.name.trim() ||
      !form.price ||
      form.stock === "" ||
      !form.material.trim() ||
      !form.story.trim() ||
      !photoAdded
    )
      return
    const existing = products.find((product) => product.id === editingId)
    const saved: ProductData = {
      id: existing?.id ?? `product-${Date.now()}`,
      name: form.name.trim(),
      maker: "Habi at Kultura",
      price: `₱${Number(form.price).toLocaleString()}`,
      image: existing?.image ?? images.textiles,
      location: existing?.location ?? "Makati, Metro Manila",
      material: form.material.trim(),
      leadTime: existing?.leadTime ?? "Ready for pickup in 2 days",
      story: form.story.trim(),
      stock: Number(form.stock),
    }
    setProducts(
      existing
        ? products.map((product) =>
            product.id === existing.id ? saved : product,
          )
        : [saved, ...products],
    )
    setShowForm(false)
    toast(existing ? `${saved.name} updated` : `${saved.name} added to Explore`)
  }
  const valid = Boolean(
    form.name.trim() &&
      form.price &&
      form.stock !== "" &&
      form.material.trim() &&
      form.story.trim() &&
      photoAdded,
  )

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store products"
        subtitle={`${sellerProducts.length} active listings`}
        goBack={() => navigate("seller-dashboard")}
        action={
          <IconButton label="Add product" icon={Plus} onClick={openAdd} />
        }
      />
      <main className="content">
        {!showForm && (
          <>
            <Button
              className="full seller-primary-action"
              icon={Plus}
              onClick={openAdd}
            >
              Add product
            </Button>
            <div className="seller-product-list">
              {sellerProducts.map((product) => (
                <article key={product.id}>
                  <img src={product.image} alt={product.name} />
                  <div>
                    <h3>{product.name}</h3>
                    <strong>{product.price}</strong>
                    <span>{product.stock} in stock</span>
                  </div>
                  <IconButton
                    label={`Edit ${product.name}`}
                    icon={Pencil}
                    onClick={() => openEdit(product)}
                  />
                </article>
              ))}
            </div>
          </>
        )}
        {showForm && (
          <form className="seller-form" onSubmit={submit}>
            <SectionTitle
              eyebrow={editingId ? "Edit listing" : "New listing"}
              title={editingId ? "Update product" : "Add a product"}
            />
            <label>
              <span>Product name</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Inabel cushion cover"
              />
            </label>
            <div className="form-split">
              <label>
                <span>Price (₱)</span>
                <input
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label>
                <span>Stock count</span>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </label>
            </div>
            <label>
              <span>Materials</span>
              <input
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
                placeholder="Local cotton, natural dye"
              />
            </label>
            <label>
              <span>Origin and story</span>
              <textarea
                value={form.story}
                onChange={(e) => setForm({ ...form, story: e.target.value })}
                placeholder="Where and how is this piece made?"
              />
            </label>
            <button
              type="button"
              className={`photo-add ${photoAdded ? "selected" : ""}`}
              onClick={() => {
                setPhotoAdded(true)
                toast("Product photo selected")
              }}
            >
              <Image size={20} />
              <span>
                <strong>
                  {photoAdded
                    ? "Product photo selected"
                    : "Choose product photo"}
                </strong>
                <small>Square photos work best</small>
              </span>
              {photoAdded ? <Check size={18} /> : <Plus size={18} />}
            </button>
            <div className="form-actions">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!valid}>
                {editingId ? "Save changes" : "Publish product"}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}

function SellerEventsScreen({
  navigate,
  events,
  setEvents,
  toast,
}: {
  navigate: (screen: Screen) => void
  events: EventData[]
  setEvents: (events: EventData[]) => void
  toast: (message: string) => void
}) {
  const emptyForm = {
    title: "",
    type: "Live demonstration",
    date: "",
    time: "",
    spots: "",
  }
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const storeEvents = events.filter(
    (event) => event.place === "Habi at Kultura",
  )
  const valid = Boolean(
    form.title.trim() && form.date && form.time && form.spots,
  )
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    const date = new Date(`${form.date}T00:00:00`)
    const displayDate = date
      .toLocaleDateString("en-US", { month: "short", day: "numeric" })
      .toUpperCase()
    const time = new Date(`${form.date}T${form.time}`).toLocaleTimeString(
      "en-US",
      { hour: "numeric", minute: "2-digit" },
    )
    const added: EventData = {
      id: `event-${Date.now()}`,
      title: form.title.trim(),
      type: form.type,
      date: form.date,
      displayDate,
      time,
      spots: Number(form.spots),
      place: "Habi at Kultura",
      image: images.textiles,
    }
    setEvents([added, ...events])
    setForm(emptyForm)
    setShowForm(false)
    toast(`${added.title} added to Local events`)
  }
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store events"
        subtitle={`${storeEvents.length} upcoming`}
        goBack={() => navigate("seller-dashboard")}
        action={
          <IconButton
            label="Add event"
            icon={Plus}
            onClick={() => setShowForm(true)}
          />
        }
      />
      <main className="content">
        {!showForm && (
          <Button
            className="full seller-primary-action"
            icon={Plus}
            onClick={() => setShowForm(true)}
          >
            Add event
          </Button>
        )}
        {showForm && (
          <form className="seller-form" onSubmit={submit}>
            <SectionTitle
              eyebrow="New event"
              title="Bring people into your craft"
            />
            <label>
              <span>Event title</span>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Meet the weaver"
              />
            </label>
            <label>
              <span>Event type</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option>Live demonstration</option>
                <option>Hands-on workshop</option>
                <option>Craft fair</option>
              </select>
            </label>
            <div className="form-split">
              <label>
                <span>Date</span>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </label>
              <label>
                <span>Time</span>
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                />
              </label>
            </div>
            <label>
              <span>Available spots</span>
              <input
                type="number"
                min="1"
                value={form.spots}
                onChange={(e) => setForm({ ...form, spots: e.target.value })}
              />
            </label>
            <div className="form-actions">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!valid}>
                Publish event
              </Button>
            </div>
          </form>
        )}
        <div className="seller-event-list">
          {storeEvents.map((event) => (
            <article key={event.id}>
              <div>
                <strong>{event.displayDate}</strong>
                <span>{event.time}</span>
              </div>
              <div>
                <span>{event.type}</span>
                <h3>{event.title}</h3>
                <p>{event.spots} available spots</p>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}

function SellerQrScreen({
  navigate,
  toast,
}: {
  navigate: (s: Screen) => void
  toast: (message: string) => void
}) {
  const cells = Array.from(
    { length: 81 },
    (_, index) => (index * 7 + (index % 5)) % 3 !== 0,
  )
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store QR"
        subtitle="Your passport check-in"
        goBack={() => navigate("seller-profile")}
      />
      <main className="content">
        <div className="store-qr-card pattern">
          <span>CRAFT TRAIL PARTNER</span>
          <h2>Habi at Kultura</h2>
          <div className="qr-code" aria-label="QR code for Habi at Kultura">
            {cells.map((filled, index) => (
              <i className={filled ? "filled" : ""} key={index} />
            ))}
          </div>
          <p>Store ID · HABI-MNL-014</p>
          <Button icon={QrCode} onClick={() => toast("Store QR downloaded")}>
            Download QR
          </Button>
        </div>
        <div className="qr-note">
          <ScanLine size={22} />
          <div>
            <strong>How scanning works</strong>
            <p>
              Customers scan this code during their visit to earn a passport
              stamp and 140 trail points.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

function SellerProfileScreen({
  navigate,
  switchToBuyer,
  toast,
  verification,
}: {
  navigate: (s: Screen) => void
  switchToBuyer: () => void
  toast: (message: string) => void
  verification: "Not submitted" | "Pending review" | "Verified"
}) {
  return (
    <div className="screen scroll-screen">
      <div className="profile-top pattern seller-profile-top">
        <div className="profile-avatar">CV</div>
        <div>
          <span>Store owner</span>
          <h1>Charo Valdez</h1>
          <p>Habi at Kultura · {verification}</p>
        </div>
        <IconButton
          label="Seller settings"
          icon={Settings2}
          onClick={() => toast("Seller settings opened")}
        />
      </div>
      <main className="content more-content">
        <button
          className="seller-profile-link"
          onClick={() => navigate("seller-qr")}
        >
          <div className="feature-icon">
            <QrCode size={21} />
          </div>
          <div>
            <strong>Store QR</strong>
            <span>Download your passport check-in code</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <button
          className="seller-switch-card buyer-switch"
          onClick={switchToBuyer}
        >
          <div className="feature-icon">
            <Compass size={21} />
          </div>
          <div>
            <strong>Switch to buyer view</strong>
            <span>Discover local craft as Mara</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <div className="community-note">
          <span>Habi at Kultura</span>
          <p>Sharing Ilocano weaving traditions with a new generation.</p>
        </div>
      </main>
    </div>
  )
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("map")
  const [sellerMode, setSellerMode] = useState(false)
  const [productItems, setProductItems] = useState<ProductData[]>(products)
  const [eventItems, setEventItems] = useState<EventData[]>(initialEvents)
  const [selectedProduct, setSelectedProduct] = useState<ProductData>(
    products[0],
  )
  const [points, setPoints] = useState(1250)
  const [stamps, setStamps] = useState(5)
  const [hasScanned, setHasScanned] = useState(false)
  const [rewardsBack, setRewardsBack] = useState<"passport" | "more">("more")
  const [verification, setVerification] =
    useState<"Not submitted" | "Pending review" | "Verified">("Not submitted")
  const [toastMessage, setToastMessage] = useState("")

  const navigate = (next: Screen) => {
    setScreen(next)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  const toast = (message: string) => {
    setToastMessage(message)
    window.setTimeout(() => setToastMessage(""), 2600)
  }
  const selectProduct = (product: ProductData) => {
    setSelectedProduct(product)
    navigate("product-detail")
  }
  const openRewards = (from: "passport" | "more") => {
    setRewardsBack(from)
    navigate("rewards")
  }
  const switchToSeller = () => {
    setSellerMode(true)
    navigate("seller-dashboard")
  }
  const switchToBuyer = () => {
    setSellerMode(false)
    navigate("more")
  }

  const renderScreen = () => {
    switch (screen) {
      case "map":
        return <MapScreen navigate={navigate} toast={toast} />
      case "passport":
        return (
          <PassportScreen
            navigate={navigate}
            toast={toast}
            points={points}
            stamps={stamps}
            scanned={hasScanned}
            onScan={() => {
              setPoints(points + 140)
              setStamps(stamps + 1)
              setHasScanned(true)
            }}
            openRewards={() => openRewards("passport")}
          />
        )
      case "products":
        return (
          <ProductsScreen
            navigate={navigate}
            selectProduct={selectProduct}
            products={productItems}
            toast={toast}
          />
        )
      case "product-detail":
        return (
          <ProductDetailScreen
            product={selectedProduct}
            navigate={navigate}
            toast={toast}
          />
        )
      case "search":
        return <SearchScreen navigate={navigate} />
      case "profiler":
        return <ProfilerScreen navigate={navigate} toast={toast} />
      case "itinerary":
        return <ItineraryScreen navigate={navigate} toast={toast} />
      case "notifications":
        return <NotificationsScreen navigate={navigate} />
      case "rewards":
        return (
          <RewardsScreen
            navigate={navigate}
            toast={toast}
            points={points}
            setPoints={setPoints}
            backTo={rewardsBack}
          />
        )
      case "messages":
        return <MessagesScreen navigate={navigate} />
      case "reviews":
        return <ReviewsScreen navigate={navigate} toast={toast} />
      case "events":
        return (
          <EventsScreen navigate={navigate} toast={toast} events={eventItems} />
        )
      case "suggestions":
        return <SuggestionsScreen navigate={navigate} />
      case "more":
        return (
          <MoreScreen
            navigate={navigate}
            points={points}
            stamps={stamps}
            openRewards={() => openRewards("more")}
            switchToSeller={switchToSeller}
            toast={toast}
          />
        )
      case "seller-dashboard":
        return (
          <SellerDashboard
            navigate={navigate}
            products={productItems}
            verification={verification}
            setVerification={setVerification}
            toast={toast}
          />
        )
      case "seller-products":
        return (
          <SellerProductsScreen
            navigate={navigate}
            products={productItems}
            setProducts={setProductItems}
            toast={toast}
          />
        )
      case "seller-events":
        return (
          <SellerEventsScreen
            navigate={navigate}
            events={eventItems}
            setEvents={setEventItems}
            toast={toast}
          />
        )
      case "seller-messages":
        return <MessagesScreen navigate={navigate} seller />
      case "seller-profile":
        return (
          <SellerProfileScreen
            navigate={navigate}
            switchToBuyer={switchToBuyer}
            toast={toast}
            verification={verification}
          />
        )
      case "seller-qr":
        return <SellerQrScreen navigate={navigate} toast={toast} />
    }
  }

  return (
    <div className="app-stage">
      <div className="desktop-note">
        <span>CRAFT TRAIL</span>
        <h2>
          Find the hands
          <br />
          behind the craft.
        </h2>
        <p>
          A mobile companion for discovering Filipino makers, meaningful
          objects, and the stories woven into them.
        </p>
        <div className="desktop-pattern" />
      </div>
      <div className="phone-shell">
        {renderScreen()}
        {sellerMode ? (
          <SellerBottomNav screen={screen} navigate={navigate} />
        ) : (
          <BottomNav screen={screen} navigate={navigate} />
        )}
        {toastMessage && (
          <div className="toast">
            <Check size={17} />
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  )
}
