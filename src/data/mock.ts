import { type StoreData, type ProductData, type EventData } from "@/types"

export const images = {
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

export const stores: StoreData[] = [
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

export const products: ProductData[] = [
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

export const initialEvents: EventData[] = [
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
