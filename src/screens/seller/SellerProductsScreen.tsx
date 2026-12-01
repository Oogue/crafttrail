import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { Check, Image, Pencil, Plus } from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { images } from "@/data/mock"
import { type ProductData } from "@/types"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function SellerProductsScreen() {
  const navigate = useNavigate()
  const { products, setProducts, toast } = useAppState()
  const sellerProducts = products.filter(
    (product) => product.maker === "Habi at Kultura",
  )
  const emptyForm = { name: "", price: "", stock: "", material: "", story: "" }
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [photoAdded, setPhotoAdded] = useState(false)

  const openAdd = () => {
    setForm(emptyForm)
    setEditingId(null)
    setPhotoAdded(false)
    setShowForm(true)
  }
  const openEdit = (product: ProductData) => {
    setForm({
      name: product.name,
      price: product.price.replace(/\D/g, ""),
      stock: String(product.stock),
      material: product.material,
      story: product.story,
    })
    setEditingId(product.id)
    setPhotoAdded(true)
    setShowForm(true)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (
      !form.name.trim() ||
      !form.price ||
      form.stock === "" ||
      !form.material.trim() ||
      !form.story.trim() ||
      !photoAdded
    )
      return
    const existing = products.find((product) => product.id === editingId)
    const saved: ProductData = {
      id: existing?.id ?? `product-${Date.now()}`,
      name: form.name.trim(),
      maker: "Habi at Kultura",
      price: `₱${Number(form.price).toLocaleString()}`,
      image: existing?.image ?? images.textiles,
      location: existing?.location ?? "Makati, Metro Manila",
      material: form.material.trim(),
      leadTime: existing?.leadTime ?? "Ready for pickup in 2 days",
      story: form.story.trim(),
      stock: Number(form.stock),
    }
    setProducts(
      existing
        ? products.map((product) =>
            product.id === existing.id ? saved : product,
          )
        : [saved, ...products],
    )
    setShowForm(false)
    toast(existing ? `${saved.name} updated` : `${saved.name} added to Explore`)
  }
  const valid = Boolean(
    form.name.trim() &&
      form.price &&
      form.stock !== "" &&
      form.material.trim() &&
      form.story.trim() &&
      photoAdded,
  )

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store products"
        subtitle={`${sellerProducts.length} active listings`}
        goBack={() => navigate(paths.seller.dashboard)}
        action={
          <IconButton label="Add product" icon={Plus} onClick={openAdd} />
        }
      />
      <main className="content">
        {!showForm && (
          <>
            <Button
              className="full seller-primary-action"
              icon={Plus}
              onClick={openAdd}
            >
              Add product
            </Button>
            <div className="seller-product-list">
              {sellerProducts.map((product) => (
                <article key={product.id}>
                  <img src={product.image} alt={product.name} />
                  <div>
                    <h3>{product.name}</h3>
                    <strong>{product.price}</strong>
                    <span>{product.stock} in stock</span>
                  </div>
                  <IconButton
                    label={`Edit ${product.name}`}
                    icon={Pencil}
                    onClick={() => openEdit(product)}
                  />
                </article>
              ))}
            </div>
          </>
        )}
        {showForm && (
          <form className="seller-form" onSubmit={submit}>
            <SectionTitle
              eyebrow={editingId ? "Edit listing" : "New listing"}
              title={editingId ? "Update product" : "Add a product"}
            />
            <label>
              <span>Product name</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Inabel cushion cover"
              />
            </label>
            <div className="form-split">
              <label>
                <span>Price (₱)</span>
                <input
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label>
                <span>Stock count</span>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </label>
            </div>
            <label>
              <span>Materials</span>
              <input
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
                placeholder="Local cotton, natural dye"
              />
            </label>
            <label>
              <span>Origin and story</span>
              <textarea
                value={form.story}
                onChange={(e) => setForm({ ...form, story: e.target.value })}
                placeholder="Where and how is this piece made?"
              />
            </label>
            <button
              type="button"
              className={`photo-add ${photoAdded ? "selected" : ""}`}
              onClick={() => {
                setPhotoAdded(true)
                toast("Product photo selected")
              }}
            >
              <Image size={20} />
              <span>
                <strong>
                  {photoAdded
                    ? "Product photo selected"
                    : "Choose product photo"}
                </strong>
                <small>Square photos work best</small>
              </span>
              {photoAdded ? <Check size={18} /> : <Plus size={18} />}
            </button>
            <div className="form-actions">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!valid}>
                {editingId ? "Save changes" : "Publish product"}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}
