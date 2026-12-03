import { useNavigate } from "react-router"
import { ChevronRight, Compass, QrCode, Settings2, Store } from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { useMyStore, verificationLabel } from "@/hooks/useMyStore"
import { firstName, initials, useProfile } from "@/hooks/useProfile"
import { paths } from "@/lib/paths"

export function SellerProfileScreen() {
  const navigate = useNavigate()
  const profile = useProfile()
  const store = useMyStore()
  const name = profile.data?.display_name ?? ""
  const switchToBuyer = () => navigate(paths.profile)
  return (
    <div className="screen scroll-screen">
      <div className="profile-top pattern seller-profile-top">
        <div className="profile-avatar">{initials(name)}</div>
        <div>
          <span>Store owner</span>
          <h1>{name}</h1>
          <p>
            {store.data?.name} ·{" "}
            {verificationLabel(store.data?.verification_status)}
          </p>
        </div>
        <IconButton
          label="Seller settings"
          icon={Settings2}
          onClick={() => navigate(paths.seller.settings)}
        />
      </div>
      <main className="content more-content">
        <button
          className="seller-profile-link"
          onClick={() => navigate(paths.seller.store)}
        >
          <div className="feature-icon">
            <Store size={21} />
          </div>
          <div>
            <strong>Store details</strong>
            <span>Name, description, category, cover photo and map pin</span>
          </div>
          <ChevronRight size={18} />
        </button>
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
            <span>Discover local craft as {firstName(name)}</span>
          </div>
          <ChevronRight size={18} />
        </button>
        <div className="community-note">
          <span>{store.data?.name}</span>
          <p>{store.data?.description}</p>
        </div>
      </main>
    </div>
  )
}
