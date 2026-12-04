import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { Download, ScanLine } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { StatusCard } from "@/components/StatusCard"
import { useMyStore } from "@/hooks/useMyStore"
import { useStoreCode } from "@/hooks/useSeller"
import { loadErrorDetail } from "@/lib/errors"
import { paths } from "@/lib/paths"
import { downloadQrPng, formatStoreCode, qrDataUrl } from "@/lib/storeQr"
import { useAppState } from "@/state/appState"

/** Points a buyer earns per stamp (claim_stamp_for_user). */
const STAMP_POINTS = 140

export function SellerQrScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const store = useMyStore()
  const code = useStoreCode()
  const [image, setImage] = useState<string | null>(null)
  const storeName = store.data?.name ?? ""

  useEffect(() => {
    if (!code.data) return
    let alive = true
    qrDataUrl(code.data).then((url) => alive && setImage(url))
    return () => {
      alive = false
    }
  }, [code.data])

  const download = async () => {
    if (!code.data) return
    try {
      await downloadQrPng(storeName, code.data)
      toast("Store QR downloaded")
    } catch {
      toast("Couldn’t create the image. Please try again.")
    }
  }

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Store QR"
        subtitle="Your passport check-in"
        goBack={() => navigate(paths.seller.profile)}
      />
      <main className="content">
        {code.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your store code"
            detail={loadErrorDetail(code.error)}
            action={
              <button className="text-action" onClick={() => code.refetch()}>
                Try again
              </button>
            }
          />
        ) : (
          <div className="store-qr-card pattern">
            <span>CRAFT TRAIL PARTNER</span>
            <h2>{storeName}</h2>
            <div className="qr-code" style={{ display: "block" }}>
              {image ? (
                <img
                  src={image}
                  alt={`QR code for ${storeName}`}
                  style={{ width: "100%", height: "100%" }}
                />
              ) : null}
            </div>
            <p>Store code · {code.data ? formatStoreCode(code.data) : "…"}</p>
            <Button icon={Download} onClick={download} disabled={!code.data}>
              Download PNG
            </Button>
          </div>
        )}
        <div className="qr-note">
          <ScanLine size={22} />
          <div>
            <strong>How scanning works</strong>
            <p>
              Customers scan this code with the Craft Trail passport or their
              phone camera to earn a stamp and {STAMP_POINTS} trail points. If
              their camera isn’t working, they can type the store code instead.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
