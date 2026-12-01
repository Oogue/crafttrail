import { useState, type FormEvent } from "react"
import {
  AlertTriangle,
  BadgeCheck,
  BarChart3,
  Camera,
  Check,
  ChevronRight,
  Gift,
  MessageCircle,
  Plus,
  QrCode,
  ScanLine,
  Star,
  Store,
} from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { SectionTitle } from "@/components/SectionTitle"
import { type Screen, type ProductData } from "@/types"

export function SellerDashboard({
  navigate,
  products,
  verification,
  setVerification,
  toast,
}: {
  navigate: (s: Screen) => void
  products: ProductData[]
  verification: "Not submitted" | "Pending review" | "Verified"
  setVerification: (
    status: "Not submitted" | "Pending review" | "Verified",
  ) => void
  toast: (message: string) => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [makerName, setMakerName] = useState("")
  const [madeIn, setMadeIn] = useState("")
  const [photoAdded, setPhotoAdded] = useState(false)
  const lowStock = products.find((product) => product.id === "inabel-runner")
  const traffic = [38, 52, 45, 68, 61, 88, 72]

  const submitDetails = (event: FormEvent) => {
    event.preventDefault()
    if (!makerName.trim() || !madeIn.trim() || !photoAdded) return
    setVerification("Pending review")
    setShowForm(false)
    toast("Maker details submitted for review")
  }

  return (
    <div className="screen scroll-screen">
      <div className="seller-hero pattern">
        <div>
          <span>Seller dashboard</span>
          <h1>Habi at Kultura</h1>
          <p>Welcome back, Charo Valdez</p>
        </div>
        <IconButton
          label="Open store QR"
          icon={QrCode}
          onClick={() => navigate("seller-qr")}
        />
      </div>
      <main className="content seller-content">
        <SectionTitle eyebrow="This week" title="Your store at a glance" />
        <div className="seller-stat-grid">
          <article>
            <Store size={18} />
            <strong>48</strong>
            <span>Store visits</span>
            <small>+12%</small>
          </article>
          <article>
            <ScanLine size={18} />
            <strong>31</strong>
            <span>Passport scans</span>
          </article>
          <article>
            <Gift size={18} />
            <strong>420</strong>
            <span>Points redeemed</span>
          </article>
          <article>
            <Star size={18} />
            <strong>3</strong>
            <span>New reviews</span>
          </article>
          <article>
            <MessageCircle size={18} />
            <strong>2</strong>
            <span>Unread messages</span>
          </article>
        </div>

        <article className="traffic-card">
          <div>
            <span>
              <BarChart3 size={18} /> Foot traffic
            </span>
            <strong>7 days</strong>
          </div>
          <div className="traffic-bars">
            {traffic.map((height, index) => (
              <span key={index}>
                <i style={{ height: `${height}%` }} />
                <small>{["M", "T", "W", "T", "F", "S", "S"][index]}</small>
              </span>
            ))}
          </div>
        </article>

        {lowStock && (
          <button
            className="low-stock-card"
            onClick={() => navigate("seller-products")}
          >
            <AlertTriangle size={20} />
            <span>
              <strong>Low-stock alert</strong>
              <small>
                {lowStock.name} · {lowStock.stock} left
              </small>
            </span>
            <ChevronRight size={18} />
          </button>
        )}

        <article
          className={`verification-card ${
            verification === "Verified" ? "verified-status" : ""
          }`}
        >
          <div className="verification-heading">
            <BadgeCheck size={22} />
            <div>
              <span>Verified maker status</span>
              <h3>{verification}</h3>
            </div>
          </div>
          <p>
            {verification === "Not submitted"
              ? "Share your workshop details so customers can trust the hands behind each piece."
              : verification === "Pending review"
                ? "Your details are with the Craft Trail team. Reviews usually take 2–3 days."
                : "Customers can see that your workshop and craft practice are verified."}
          </p>
          {verification === "Not submitted" && !showForm && (
            <Button variant="secondary" onClick={() => setShowForm(true)}>
              Submit maker details
            </Button>
          )}
          {showForm && (
            <form className="seller-form compact-form" onSubmit={submitDetails}>
              <label>
                <span>Maker name</span>
                <input
                  value={makerName}
                  onChange={(e) => setMakerName(e.target.value)}
                  placeholder="e.g. Charo Valdez"
                />
              </label>
              <label>
                <span>Where it is made</span>
                <input
                  value={madeIn}
                  onChange={(e) => setMadeIn(e.target.value)}
                  placeholder="City or province"
                />
              </label>
              <button
                type="button"
                className={`photo-add ${photoAdded ? "selected" : ""}`}
                onClick={() => setPhotoAdded(true)}
              >
                <Camera size={20} />
                <span>
                  <strong>
                    {photoAdded ? "Workshop photo added" : "Add workshop photo"}
                  </strong>
                  <small>Show your workspace and tools</small>
                </span>
                {photoAdded ? <Check size={18} /> : <Plus size={18} />}
              </button>
              <div className="form-actions">
                <Button variant="ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!makerName.trim() || !madeIn.trim() || !photoAdded}
                >
                  Submit for review
                </Button>
              </div>
            </form>
          )}
          {verification === "Pending review" && (
            <Button
              variant="ghost"
              onClick={() => {
                setVerification("Verified")
                toast("Maker status verified")
              }}
            >
              Complete demo review
            </Button>
          )}
        </article>
      </main>
    </div>
  )
}
