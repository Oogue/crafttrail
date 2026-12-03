import { useState, type FormEvent } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { Pencil, Plus } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ImageUpload } from "@/components/ImageUpload"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { craftCategories } from "@/data/places"
import {
  useArchiveProduct,
  useSaveProduct,
  useSellerProducts,
} from "@/hooks/useSeller"
import { loadErrorDetail } from "@/lib/errors"
import { peso } from "@/lib/format"
import { imageOr } from "@/lib/images"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

type Product = NonNullable<ReturnType<typeof useSellerProducts>["data"]>[number]

const DEFAULT_LEAD_TIME = "Ready for pickup in 2 days"

export function SellerProductsScreen() {
  const navigate = useNavigate()
  const products = useSellerProducts()
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(false)
  const editId = params.get("edit")
  const editing = products.data?.find((p) => p.id === editId) ?? null
  const formOpen = adding || Boolean(editing)

  const closeForm = () => {
    setAdding(false)
    setParams({}, { replace: true })
  }
  const openAdd = () => {
    setParams({}, { replace: true })
    setAdding(true)
  }

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store products"
        subtitle={
          products.data
            ? `${products.data.length} active ${
                products.data.length === 1 ? "listing" : "listings"
              }`
            : "Your listings"
        }
        goBack={() => navigate(paths.seller.dashboard)}
        action={
          <IconButton label="Add product" icon={Plus} onClick={openAdd} />
        }
      />
      <main className="content">
        {formOpen ? (
          <ProductForm
            key={editing?.id ?? "new"}
            product={editing}
            onDone={closeForm}
          />
        ) : (
          <>
            <Button
              className="full seller-primary-action"
              icon={Plus}
              onClick={openAdd}
            >
              Add product
            </Button>
            {products.isPending ? (
              <StatusCard kind="loading" title="Loading your products…" />
            ) : products.isError ? (
              <StatusCard
                kind="error"
                title="Couldn’t load your products"
                detail={loadErrorDetail(products.error)}
                action={
                  <button
                    className="text-action"
                    onClick={() => products.refetch()}
                  >
                    Try again
                  </button>
                }
              />
            ) : products.data.length === 0 ? (
              <StatusCard
                kind="empty"
                title="No products yet"
                detail="Add your first piece so buyers can find it in Explore."
              />
            ) : (
              <div className="seller-product-list">
                {products.data.map((product) => (
                  <article key={product.id}>
                    <img src={imageOr(product.image_url)} alt={product.name} />
                    <div>
                      <h3>{product.name}</h3>
                      <strong>{peso(product.price)}</strong>
                      <span>
                        {product.stock} in stock
                        {product.is_gift ? " · Good as a gift" : ""}
                      </span>
                    </div>
                    <IconButton
                      label={`Edit ${product.name}`}
                      icon={Pencil}
                      onClick={() =>
                        setParams({ edit: product.id }, { replace: true })
                      }
                    />
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

type ProductFormProps = {
  product: Product | null
  onDone: () => void
}

function ProductForm({ product, onDone }: ProductFormProps) {
  const { toast } = useAppState()
  const save = useSaveProduct()
  const archive = useArchiveProduct()
  const [name, setName] = useState(product?.name ?? "")
  const [category, setCategory] = useState(
    product?.category ?? craftCategories[0],
  )
  const [price, setPrice] = useState(product ? String(product.price) : "")
  const [stock, setStock] = useState(product ? String(product.stock) : "")
  const [material, setMaterial] = useState(product?.material ?? "")
  const [origin, setOrigin] = useState(product?.origin ?? "")
  const [story, setStory] = useState(product?.story ?? "")
  const [leadTime, setLeadTime] = useState(
    product?.lead_time || DEFAULT_LEAD_TIME,
  )
  const [isGift, setIsGift] = useState(product?.is_gift ?? false)
  const [photo, setPhoto] = useState<File | null>(null)
  const [tried, setTried] = useState(false)

  const priceNumber = Number(price)
  const stockNumber = Number(stock)
  const problems = [
    !name.trim() && "Add a product name.",
    !(price.trim() && Number.isFinite(priceNumber) && priceNumber > 0) &&
      "Price must be more than ₱0.",
    !(stock.trim() && Number.isInteger(stockNumber) && stockNumber >= 0) &&
      "Stock must be a whole number, 0 or more.",
    !material.trim() && "Add the materials.",
    !story.trim() && "Add the piece’s story.",
    !product && !photo && "Add a product photo.",
  ].filter(Boolean) as string[]

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setTried(true)
    if (problems.length) return
    save.mutate(
      {
        id: product?.id ?? null,
        name: name.trim(),
        category,
        price: Math.round(priceNumber),
        stock: stockNumber,
        material: material.trim(),
        origin: origin.trim(),
        story: story.trim(),
        leadTime: leadTime.trim() || DEFAULT_LEAD_TIME,
        isGift,
        photo,
        existingImageUrl: product?.image_url ?? null,
      },
      {
        onSuccess: () => {
          toast(
            product
              ? `${name.trim()} updated`
              : `${name.trim()} added to Explore`,
          )
          onDone()
        },
      },
    )
  }

  const remove = () => {
    if (!product) return
    if (
      !window.confirm(
        `Remove ${product.name} from your store? Buyers will no longer see it. Its reviews are kept.`,
      )
    )
      return
    archive.mutate(product.id, {
      onSuccess: () => {
        toast(`${product.name} removed from your store`)
        onDone()
      },
    })
  }

  return (
    <form className="seller-form" onSubmit={submit} noValidate>
      <SectionTitle
        eyebrow={product ? "Edit listing" : "New listing"}
        title={product ? "Update product" : "Add a product"}
      />
      <label>
        <span>Product name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="e.g. Woven cushion cover"
        />
      </label>
      <label>
        <span>Category</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {craftCategories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="form-split">
        <label>
          <span>Price (₱)</span>
          <input
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          <span>Stock count</span>
          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </label>
      </div>
      <label>
        <span>Materials</span>
        <input
          value={material}
          onChange={(e) => setMaterial(e.target.value)}
          placeholder="Local cotton, natural dye"
        />
      </label>
      <label>
        <span>Where it is made</span>
        <input
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          placeholder="Town, province"
        />
      </label>
      <label>
        <span>Origin and story</span>
        <textarea
          value={story}
          onChange={(e) => setStory(e.target.value)}
          maxLength={2000}
          placeholder="Where and how is this piece made?"
        />
      </label>
      <label>
        <span>Availability</span>
        <input
          value={leadTime}
          onChange={(e) => setLeadTime(e.target.value)}
          placeholder={DEFAULT_LEAD_TIME}
        />
      </label>
      <label
        className="toggle-row standalone"
        // .seller-form label/span rules would otherwise stack this row.
        style={{ display: "flex" }}
      >
        <span
          style={{
            display: "flex",
            flexDirection: "column",
            marginBottom: 0,
            fontSize: "inherit",
            fontWeight: "inherit",
          }}
        >
          <strong>Good as a gift</strong>
          <small>Shows in the Gifts filter in Explore</small>
        </span>
        <input
          type="checkbox"
          checked={isGift}
          onChange={() => setIsGift(!isGift)}
          style={{ width: 40, height: 22, padding: 0 }}
        />
      </label>
      <ImageUpload
        title={product ? "Replace product photo" : "Choose product photo"}
        hint="Square photos work best"
        file={photo}
        hasExisting={Boolean(product?.image_url)}
        onChange={setPhoto}
      />
      {tried && problems.length > 0 && (
        <div className="pickup-note" role="alert">
          <div>
            {problems.map((p) => (
              <strong key={p}>{p}</strong>
            ))}
          </div>
        </div>
      )}
      {(save.isError || archive.isError) && (
        <small role="alert" style={{ color: "var(--clay)" }}>
          Couldn’t save. {loadErrorDetail(save.error ?? archive.error)}
        </small>
      )}
      <div className="form-actions">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending
            ? "Saving…"
            : product
              ? "Save changes"
              : "Publish product"}
        </Button>
      </div>
      {product && (
        <button
          type="button"
          className="text-action"
          onClick={remove}
          disabled={archive.isPending}
        >
          {archive.isPending ? "Removing…" : "Remove from my store"}
        </button>
      )}
    </form>
  )
}
