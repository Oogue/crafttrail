import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import {
  AlertTriangle,
  BadgeCheck,
  BarChart3,
  ChevronRight,
  Gift,
  MessageCircle,
  QrCode,
  ScanLine,
  Star,
  Store,
} from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { ImageUpload } from "@/components/ImageUpload"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { useMyStore, verificationLabel } from "@/hooks/useMyStore"
import { useProfile } from "@/hooks/useProfile"
import {
  useLatestVerification,
  useSellerDashboard,
  useSubmitVerification,
  type DashboardStats,
} from "@/hooks/useSeller"
import { loadErrorDetail } from "@/lib/errors"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

const weekdayLetter = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { weekday: "narrow" })

/** "+12%" / "−5%" vs the previous 7 days; hidden without earlier data. */
function weekChange(stats: DashboardStats) {
  if (!stats.scans_prev_week) return null
  const pct = Math.round(
    ((stats.scans - stats.scans_prev_week) / stats.scans_prev_week) * 100,
  )
  return `${pct >= 0 ? "+" : "−"}${Math.abs(pct)}%`
}

export function SellerDashboard() {
  const navigate = useNavigate()
  const profile = useProfile()
  const store = useMyStore()
  const dashboard = useSellerDashboard()
  const stats = dashboard.data
  const maxDaily = Math.max(
    1,
    ...(stats?.daily_scans.map((d) => d.scans) ?? [0]),
  )
  const change = stats ? weekChange(stats) : null

  return (
    <div className="screen scroll-screen">
      <div className="seller-hero pattern">
        <div>
          <span>Seller dashboard</span>
          <h1>{store.data?.name}</h1>
          <p>Welcome back, {profile.data?.display_name}</p>
        </div>
        <IconButton
          label="Open store QR"
          icon={QrCode}
          onClick={() => navigate(paths.seller.qr)}
        />
      </div>
      <main className="content seller-content">
        <SectionTitle eyebrow="This week" title="Your store at a glance" />
        {dashboard.isPending ? (
          <StatusCard kind="loading" title="Loading this week’s numbers…" />
        ) : dashboard.isError || !stats ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your numbers"
            detail={loadErrorDetail(dashboard.error)}
            action={
              <button
                className="text-action"
                onClick={() => dashboard.refetch()}
              >
                Try again
              </button>
            }
          />
        ) : (
          <>
            <div className="seller-stat-grid">
              <article>
                <Store size={18} />
                <strong>{stats.visitors}</strong>
                <span>Store visits</span>
                {change && (
                  <small title="Passport scans vs the previous 7 days">
                    {change}
                  </small>
                )}
              </article>
              <article>
                <ScanLine size={18} />
                <strong>{stats.scans}</strong>
                <span>Passport scans</span>
              </article>
              <article>
                <Gift size={18} />
                <strong>{stats.points_redeemed.toLocaleString()}</strong>
                <span>Points redeemed</span>
              </article>
              <article>
                <Star size={18} />
                <strong>{stats.new_reviews}</strong>
                <span>New reviews</span>
              </article>
              <article>
                <MessageCircle size={18} />
                <strong>{stats.unread_messages}</strong>
                <span>Unread messages</span>
              </article>
            </div>

            <article className="traffic-card">
              <div>
                <span>
                  <BarChart3 size={18} /> Foot traffic
                </span>
                <strong>Passport scans · 7 days</strong>
              </div>
              <div className="traffic-bars">
                {stats.daily_scans.map((d) => (
                  <span key={d.day} title={`${d.day}: ${d.scans} scans`}>
                    <i style={{ height: `${(d.scans / maxDaily) * 100}%` }} />
                    <small>{weekdayLetter(d.day)}</small>
                  </span>
                ))}
              </div>
            </article>

            {stats.low_stock_product_id && (
              <button
                className="low-stock-card"
                onClick={() =>
                  navigate(
                    `${paths.seller.products}?edit=${stats.low_stock_product_id}`,
                  )
                }
              >
                <AlertTriangle size={20} />
                <span>
                  <strong>Low-stock alert</strong>
                  <small>
                    {stats.low_stock_name} · {stats.low_stock} left
                  </small>
                </span>
                <ChevronRight size={18} />
              </button>
            )}
          </>
        )}

        <VerificationCard />
      </main>
    </div>
  )
}

function VerificationCard() {
  const { toast } = useAppState()
  const store = useMyStore()
  const latest = useLatestVerification()
  const submit = useSubmitVerification()
  const [showForm, setShowForm] = useState(false)
  const [makerName, setMakerName] = useState("")
  const [madeIn, setMadeIn] = useState("")
  const [photo, setPhoto] = useState<File | null>(null)
  const status = store.data?.verification_status
  const rejected =
    status === "not_submitted" && latest.data?.status === "rejected"
  const valid = makerName.trim() && madeIn.trim() && photo

  const submitDetails = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    submit.mutate(
      { makerName: makerName.trim(), madeIn: madeIn.trim(), photo: photo! },
      {
        onSuccess: () => {
          setShowForm(false)
          toast("Maker details submitted for review")
        },
      },
    )
  }

  return (
    <article
      className={`verification-card ${
        status === "verified" ? "verified-status" : ""
      }`}
    >
      <div className="verification-heading">
        <BadgeCheck size={22} />
        <div>
          <span>Verified maker status</span>
          <h3>{verificationLabel(status)}</h3>
        </div>
      </div>
      <p>
        {status === "verified"
          ? "Customers can see that your workshop and craft practice are verified."
          : status === "pending"
            ? `Your details are with the Craft Trail team${
                store.data?.verification_submitted_at
                  ? ` (sent ${new Date(store.data.verification_submitted_at).toLocaleDateString("en-PH", { month: "short", day: "numeric" })})`
                  : ""
              }. Reviews usually take 2–3 days.`
            : rejected
              ? `Not approved yet: ${latest.data?.review_note ?? "please check your details"}. You can submit again.`
              : "Share your workshop details so customers can trust the hands behind each piece."}
      </p>
      {status === "not_submitted" && !showForm && (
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
              placeholder="The person who makes the pieces"
              maxLength={120}
            />
          </label>
          <label>
            <span>Where it is made</span>
            <input
              value={madeIn}
              onChange={(e) => setMadeIn(e.target.value)}
              placeholder="City or province"
              maxLength={120}
            />
          </label>
          <ImageUpload
            title="Add workshop photo"
            hint="Show your workspace and tools (private to the review team)"
            file={photo}
            hasExisting={false}
            onChange={setPhoto}
          />
          {submit.isError && (
            <small role="alert" style={{ color: "var(--clay)" }}>
              Couldn’t submit. {loadErrorDetail(submit.error)}
            </small>
          )}
          <div className="form-actions">
            <Button variant="ghost" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || submit.isPending}>
              {submit.isPending ? "Submitting…" : "Submit for review"}
            </Button>
          </div>
        </form>
      )}
    </article>
  )
}
