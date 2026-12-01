import { useState } from "react"
import { Heart, Search } from "lucide-react"
import { Button } from "@/components/Button"
import { Chip } from "@/components/Chip"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { images } from "@/data/mock"
import { type Screen, type ProductData } from "@/types"

export function ProductsScreen({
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
