/** ₱1,280 */
export const peso = (amount: number) => `₱${amount.toLocaleString("en-PH")}`

/** 0.7 km / 12 km */
export const km = (distance: number | null | undefined) =>
  distance == null
    ? ""
    : `${distance < 10 ? distance.toFixed(1) : Math.round(distance)} km`

/** 4.8 */
export const ratingText = (rating: number | null | undefined) =>
  rating ? Number(rating).toFixed(1) : "New"

export const googleMapsDirections = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
