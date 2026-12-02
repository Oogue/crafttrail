import { useNavigate } from "react-router"
import { QrCode, ScanLine } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { useMyStore } from "@/hooks/useMyStore"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function SellerQrScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const store = useMyStore()
  const storeName = store.data?.name ?? ""
  const cells = Array.from(
    { length: 81 },
    (_, index) => (index * 7 + (index % 5)) % 3 !== 0,
  )
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store QR"
        subtitle="Your passport check-in"
        goBack={() => navigate(paths.seller.profile)}
      />
      <main className="content">
        <div className="store-qr-card pattern">
          <span>CRAFT TRAIL PARTNER</span>
          <h2>{storeName}</h2>
          <div className="qr-code" aria-label={`QR code for ${storeName}`}>
            {cells.map((filled, index) => (
              <i className={filled ? "filled" : ""} key={index} />
            ))}
          </div>
          <p>Store ID · HABI-MNL-014</p>
          <Button icon={QrCode} onClick={() => toast("Store QR downloaded")}>
            Download QR
          </Button>
        </div>
        <div className="qr-note">
          <ScanLine size={22} />
          <div>
            <strong>How scanning works</strong>
            <p>
              Customers scan this code during their visit to earn a passport
              stamp and 140 trail points.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
