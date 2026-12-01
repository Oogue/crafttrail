export type Screen = "map" | "passport" | "products" | "product-detail" | "search" | "profiler" | "itinerary" | "notifications" | "rewards" | "messages" | "reviews" | "events" | "suggestions" | "more" | "seller-dashboard" | "seller-products" | "seller-events" | "seller-messages" | "seller-profile" | "seller-qr"

export type StoreData = {
  name: string
  place: string
  category: string
  distance: string
  rating: string
  image: string
  accent: string
}

export type ProductData = {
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

export type EventData = {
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
