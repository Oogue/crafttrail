import { useNavigate } from "react-router"
import { ChevronRight, Compass, QrCode, Settings2 } from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function SellerProfileScreen() {
  const navigate = useNavigate()
  const { verification, toast } = useAppState()
  const switchToBuyer = () => navigate(paths.profile)
  return (
    <div className="screen scroll-screen">
      <div className="profile-top pattern seller-profile-top">
        <div className="profile-avatar">CV</div>
        <div>
          <span>Store owner</span>
          <h1>Charo Valdez</h1>
          <p>Habi at Kultura · {verification}</p>
        </div>
        <IconButton
          label="Seller settings"
          icon={Settings2}
          onClick={() => toast("Seller settings opened")}
        />
      </div>
      <main className="content more-content">
        <button
          className="seller-profile-link"
          onClick={() => navigate(paths.seller.qr)}
        >
          <div className="feature-icon">
            <QrCode size={21} />
          </div>
          <div>
            <strong>Store QR</strong>
            <span>Download your passport check-in code</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <button
          className="seller-switch-card buyer-switch"
          onClick={switchToBuyer}
        >
          <div className="feature-icon">
            <Compass size={21} />
          </div>
          <div>
            <strong>Switch to buyer view</strong>
            <span>Discover local craft as Mara</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <div className="community-note">
          <span>Habi at Kultura</span>
          <p>Sharing Ilocano weaving traditions with a new generation.</p>
        </div>
      </main>
    </div>
  )
}
