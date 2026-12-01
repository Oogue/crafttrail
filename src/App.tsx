import { BrowserRouter, Navigate, Route, Routes } from "react-router"
import { AppShell } from "@/components/AppShell"
import { AppStateProvider } from "@/state/AppStateProvider"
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

export default function App() {
  return (
    <BrowserRouter>
      <AppStateProvider>
        <Routes>
          <Route element={<AppShell />}>
            {/* Buyer */}
            <Route index element={<MapScreen />} />
            <Route path="passport" element={<PassportScreen />} />
            <Route path="explore" element={<ProductsScreen />} />
            <Route
              path="explore/:productId"
              element={<ProductDetailScreen />}
            />
            <Route path="search" element={<SearchScreen />} />
            <Route path="for-you" element={<ProfilerScreen />} />
            <Route path="plan" element={<ItineraryScreen />} />
            <Route path="notifications" element={<NotificationsScreen />} />
            <Route path="rewards" element={<RewardsScreen />} />
            <Route
              path="messages/:conversationId?"
              element={<MessagesScreen />}
            />
            <Route path="reviews" element={<ReviewsScreen />} />
            <Route path="events" element={<EventsScreen />} />
            <Route path="suggestions" element={<SuggestionsScreen />} />
            <Route path="profile" element={<MoreScreen />} />

            {/* Seller */}
            <Route path="seller">
              <Route index element={<SellerDashboard />} />
              <Route path="products" element={<SellerProductsScreen />} />
              <Route path="events" element={<SellerEventsScreen />} />
              <Route
                path="messages/:conversationId?"
                element={<MessagesScreen seller />}
              />
              <Route path="profile" element={<SellerProfileScreen />} />
              <Route path="qr" element={<SellerQrScreen />} />
              <Route path="*" element={<Navigate to="/seller" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AppStateProvider>
    </BrowserRouter>
  )
}
