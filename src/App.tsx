import { useState } from "react"
import { Check } from "lucide-react"
import { BottomNav } from "@/components/BottomNav"
import { SellerBottomNav } from "@/components/SellerBottomNav"
import { products, initialEvents } from "@/data/mock"
import { EventsScreen } from "@/screens/EventsScreen"
import { ItineraryScreen } from "@/screens/ItineraryScreen"
import { MapScreen } from "@/screens/MapScreen"
import { MessagesScreen } from "@/screens/MessagesScreen"
import { MoreScreen } from "@/screens/MoreScreen"
import { NotificationsScreen } from "@/screens/NotificationsScreen"
import { PassportScreen } from "@/screens/PassportScreen"
import { ProductDetailScreen } from "@/screens/ProductDetailScreen"
import { ProductsScreen } from "@/screens/ProductsScreen"
import { ProfilerScreen } from "@/screens/ProfilerScreen"
import { ReviewsScreen } from "@/screens/ReviewsScreen"
import { RewardsScreen } from "@/screens/RewardsScreen"
import { SearchScreen } from "@/screens/SearchScreen"
import { SuggestionsScreen } from "@/screens/SuggestionsScreen"
import { SellerDashboard } from "@/screens/seller/SellerDashboard"
import { SellerEventsScreen } from "@/screens/seller/SellerEventsScreen"
import { SellerProductsScreen } from "@/screens/seller/SellerProductsScreen"
import { SellerProfileScreen } from "@/screens/seller/SellerProfileScreen"
import { SellerQrScreen } from "@/screens/seller/SellerQrScreen"
import { type Screen, type ProductData, type EventData } from "@/types"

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
