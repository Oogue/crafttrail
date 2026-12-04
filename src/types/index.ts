/** Shape the StoreCard component renders (see toStoreCard). */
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
