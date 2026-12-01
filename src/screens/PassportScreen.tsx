import { useNavigate } from "react-router"
import { Camera, Check, Gift, MapPin, QrCode } from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { SectionTitle } from "@/components/SectionTitle"
import { images } from "@/data/mock"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function PassportScreen() {
  const navigate = useNavigate()
  const {
    points,
    stamps,
    hasScanned: scanned,
    claimStamp: onScan,
  } = useAppState()
  const openRewards = () => navigate(paths.rewards)
  const scan = () => {
    if (!scanned) onScan()
  }
  return (
    <div className="screen scroll-screen">
      <div className="passport-hero pattern">
        <div className="brand-line light">
          <div>
            <span>My Craft Passport</span>
            <p>One visit, one story</p>
          </div>
          <IconButton label="View rewards" icon={Gift} onClick={openRewards} />
        </div>
        <div className="points-card">
          <div>
            <small>Your trail points</small>
            <strong>{points.toLocaleString()}</strong>
          </div>
          <div className="level-badge">Habì Explorer</div>
        </div>
      </div>
      <main className="content passport-content">
        <button
          className={`scanner-card ${scanned ? "scanned" : ""}`}
          onClick={scan}
        >
          <div className="scan-corners">
            <QrCode size={58} />
          </div>
          <strong>
            {scanned ? "Passport stamp added!" : "Scan a maker QR"}
          </strong>
          <span>
            {scanned
              ? "+140 points · Habi at Kultura"
              : "Discover its maker, materials, and story"}
          </span>
          <div className="scan-cta">
            {scanned ? <Check size={18} /> : <Camera size={18} />}{" "}
            {scanned ? "Scanned" : "Open camera"}
          </div>
        </button>
        {scanned && (
          <article className="maker-story">
            <img
              src={images.textiles}
              alt="Colorful handwoven textile detail"
            />
            <div>
              <span>Meet the maker</span>
              <h3>Aling Nena’s Inabel</h3>
              <p>
                Woven in Ilocos on a traditional wooden loom, carrying a craft
                taught through four generations.
              </p>
            </div>
          </article>
        )}
        <SectionTitle
          eyebrow="Your collection"
          title="Trail stamps"
          action={<span className="count">{stamps} of 12</span>}
        />
        <div className="stamp-grid">
          {["Inabel", "Burnay", "Rattan", "Capiz", "T’nalak", "Habi"].map(
            (stamp, index) => (
              <div
                className={`stamp ${index >= stamps ? "locked" : ""}`}
                key={stamp}
              >
                <div>
                  {index >= stamps ? <MapPin size={22} /> : stamp.slice(0, 1)}
                </div>
                <span>{stamp}</span>
              </div>
            ),
          )}
        </div>
      </main>
    </div>
  )
}
