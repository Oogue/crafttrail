import { QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Navigate, Route, Routes } from "react-router"
import { AuthProvider } from "@/auth/AuthProvider"
import { AppShell } from "@/components/AppShell"
import { PwaUpdater } from "@/components/PwaUpdater"
import {
  RequireAuth,
  RequireSeller,
  RequireStore,
} from "@/components/RouteGuards"
import { lazyScreen } from "@/lib/lazyScreen"
import { queryClient } from "@/lib/queryClient"
import { AppStateProvider } from "@/state/AppStateProvider"

// Each screen is its own chunk, loaded on first visit (AppShell shows
// the loading screen meanwhile). MapLibre and qrcode load with the screens
// that use them.
const EventsScreen = lazyScreen(
  () => import("@/screens/EventsScreen"),
  "EventsScreen",
)
const LoginScreen = lazyScreen(
  () => import("@/screens/LoginScreen"),
  "LoginScreen",
)
const SettingsScreen = lazyScreen(
  () => import("@/screens/SettingsScreen"),
  "SettingsScreen",
)
const SellerOnboardingScreen = lazyScreen(
  () => import("@/screens/seller/SellerOnboardingScreen"),
  "SellerOnboardingScreen",
)
const ItineraryScreen = lazyScreen(
  () => import("@/screens/ItineraryScreen"),
  "ItineraryScreen",
)
const MapScreen = lazyScreen(() => import("@/screens/MapScreen"), "MapScreen")
const MessagesScreen = lazyScreen(
  () => import("@/screens/MessagesScreen"),
  "MessagesScreen",
)
const MoreScreen = lazyScreen(
  () => import("@/screens/MoreScreen"),
  "MoreScreen",
)
const NotificationsScreen = lazyScreen(
  () => import("@/screens/NotificationsScreen"),
  "NotificationsScreen",
)
const PassportScreen = lazyScreen(
  () => import("@/screens/PassportScreen"),
  "PassportScreen",
)
const ProductDetailScreen = lazyScreen(
  () => import("@/screens/ProductDetailScreen"),
  "ProductDetailScreen",
)
const ProductsScreen = lazyScreen(
  () => import("@/screens/ProductsScreen"),
  "ProductsScreen",
)
const ProfilerScreen = lazyScreen(
  () => import("@/screens/ProfilerScreen"),
  "ProfilerScreen",
)
const ReviewsScreen = lazyScreen(
  () => import("@/screens/ReviewsScreen"),
  "ReviewsScreen",
)
const RewardsScreen = lazyScreen(
  () => import("@/screens/RewardsScreen"),
  "RewardsScreen",
)
const SearchScreen = lazyScreen(
  () => import("@/screens/SearchScreen"),
  "SearchScreen",
)
const SuggestionsScreen = lazyScreen(
  () => import("@/screens/SuggestionsScreen"),
  "SuggestionsScreen",
)
const SellerDashboard = lazyScreen(
  () => import("@/screens/seller/SellerDashboard"),
  "SellerDashboard",
)
const SellerEventsScreen = lazyScreen(
  () => import("@/screens/seller/SellerEventsScreen"),
  "SellerEventsScreen",
)
const SellerProductsScreen = lazyScreen(
  () => import("@/screens/seller/SellerProductsScreen"),
  "SellerProductsScreen",
)
const SellerProfileScreen = lazyScreen(
  () => import("@/screens/seller/SellerProfileScreen"),
  "SellerProfileScreen",
)
const SellerQrScreen = lazyScreen(
  () => import("@/screens/seller/SellerQrScreen"),
  "SellerQrScreen",
)
const PrivacyScreen = lazyScreen(
  () => import("@/screens/PrivacyScreen"),
  "PrivacyScreen",
)
const SellerStoreScreen = lazyScreen(
  () => import("@/screens/seller/SellerStoreScreen"),
  "SellerStoreScreen",
)

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppStateProvider>
            <PwaUpdater />
            <Routes>
              <Route element={<AppShell />}>
                <Route path="login" element={<LoginScreen />} />
                <Route path="privacy" element={<PrivacyScreen />} />

                <Route element={<RequireAuth />}>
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
                  <Route
                    path="notifications"
                    element={<NotificationsScreen />}
                  />
                  <Route path="rewards" element={<RewardsScreen />} />
                  <Route
                    path="messages/:conversationId?"
                    element={<MessagesScreen />}
                  />
                  <Route path="reviews" element={<ReviewsScreen />} />
                  <Route path="events" element={<EventsScreen />} />
                  <Route path="suggestions" element={<SuggestionsScreen />} />
                  <Route path="profile" element={<MoreScreen />} />
                  <Route path="settings" element={<SettingsScreen />} />

                  {/* Seller: role-guarded; a store is required except onboarding */}
                  <Route path="seller" element={<RequireSeller />}>
                    <Route
                      path="onboarding"
                      element={<SellerOnboardingScreen />}
                    />
                    <Route element={<RequireStore />}>
                      <Route index element={<SellerDashboard />} />
                      <Route
                        path="products"
                        element={<SellerProductsScreen />}
                      />
                      <Route path="events" element={<SellerEventsScreen />} />
                      <Route
                        path="messages/:conversationId?"
                        element={<MessagesScreen seller />}
                      />
                      <Route path="profile" element={<SellerProfileScreen />} />
                      <Route path="qr" element={<SellerQrScreen />} />
                      <Route path="store" element={<SellerStoreScreen />} />
                      <Route
                        path="settings"
                        element={<SettingsScreen seller />}
                      />
                    </Route>
                    <Route
                      path="*"
                      element={<Navigate to="/seller" replace />}
                    />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Route>
            </Routes>
          </AppStateProvider>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
