export type StoreData = {
  name: string
  place: string
  category: string
  distance: string
  rating: string
  image: string
  accent: string
  /** false hides the "Verified maker" line (pending/unsubmitted stores). */
  verified?: boolean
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

export type VerificationStatus = "Not submitted" | "Pending review" | "Verified"
