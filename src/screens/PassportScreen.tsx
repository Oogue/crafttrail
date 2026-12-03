import { useCallback, useEffect, useState, type FormEvent } from "react"
import { useNavigate, useSearchParams } from "react-router"
import {
  AlertTriangle,
  Camera,
  Check,
  Gift,
  KeyRound,
  LoaderCircle,
  MapPin,
  QrCode,
} from "lucide-react"
import { Button } from "@/components/Button"
import { IconButton } from "@/components/IconButton"
import { QrScanner, type CameraProblem } from "@/components/QrScanner"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import {
  useClaimStamp,
  usePassportStamps,
  usePassportSummary,
  type ClaimResult,
} from "@/hooks/usePassport"
import { loadErrorDetail } from "@/lib/errors"
import { paths } from "@/lib/paths"
import { imageOr } from "@/lib/images"

const claimMessage = (result: ClaimResult) => {
  switch (result.status) {
    case "invalid_token":
      return "That isn’t a Craft Trail store code. Check it and try again."
    case "already_stamped_today":
      return `You already stamped ${result.store_name} today. Come back tomorrow for another stamp.`
    case "own_store":
      return "You can’t stamp your own store."
    case "unauthorized":
      return "Please sign in again to collect stamps."
    default:
      return "Couldn’t add the stamp. Please try again."
  }
}

const cameraMessage = (problem: CameraProblem) =>
  problem === "denied"
    ? "Camera access is off. Enter the store’s code instead, or allow the camera in your browser settings."
    : "No camera is available here. Enter the store’s code instead."

export function PassportScreen() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const summary = usePassportSummary()
  const stamps = usePassportStamps()
  const claim = useClaimStamp()
  const { mutate: claimStamp, reset: resetClaim } = claim

  const [scanning, setScanning] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [code, setCode] = useState("")
  const [cameraNotice, setCameraNotice] = useState<string | null>(null)

  const result = claim.data
  const stamped = result?.status === "stamped" ? result : null
  const claimError = claim.isError
    ? `Couldn’t add the stamp. ${loadErrorDetail(claim.error)}`
    : result && !stamped
      ? claimMessage(result)
      : null

  /** Same handler for camera scans, typed codes and passport links. */
  const handleCode = useCallback(
    (raw: string) => {
      setScanning(false)
      setCameraNotice(null)
      claimStamp(raw)
    },
    [claimStamp],
  )

  // A store QR scanned with the phone's own camera opens /passport?code=…
  const linkCode = params.get("code")
  useEffect(() => {
    if (!linkCode) return
    claimStamp(linkCode)
    setParams({}, { replace: true })
  }, [linkCode, claimStamp, setParams])

  // Browser checks (VITE_E2E builds only) feed a scan into the same handler.
  useEffect(() => {
    if (import.meta.env.VITE_E2E !== "1") return
    const w = window as unknown as Record<string, unknown>
    w.__craftTrailScan = handleCode
    return () => {
      delete w.__craftTrailScan
    }
  }, [handleCode])

  const startScan = () => {
    if (claim.isPending) return
    resetClaim()
    setCameraNotice(null)
    setScanning(true)
  }

  const onCameraError = (problem: CameraProblem) => {
    setScanning(false)
    setCameraNotice(cameraMessage(problem))
    setManualOpen(true)
  }

  const submitCode = (event: FormEvent) => {
    event.preventDefault()
    if (!code.trim()) return
    setCameraNotice(null)
    claimStamp(code, {
      onSuccess: (result) => {
        if (result.status === "stamped") setCode("")
      },
    })
  }

  const points = summary.data?.points_balance
  const notice = cameraNotice ?? claimError

  return (
    <div className="screen scroll-screen">
      <div className="passport-hero pattern">
        <div className="brand-line light">
          <div>
            <span>My Craft Passport</span>
            <p>One visit, one story</p>
          </div>
          <IconButton
            label="View rewards"
            icon={Gift}
            onClick={() => navigate(paths.rewards)}
          />
        </div>
        <div className="points-card">
          <div>
            <small>Your trail points</small>
            <strong>{points == null ? "…" : points.toLocaleString()}</strong>
          </div>
          <div className="level-badge">{summary.data?.level ?? "…"}</div>
        </div>
      </div>
      <main className="content passport-content">
        {scanning ? (
          <div className="scanner-card">
            <QrScanner onDecoded={handleCode} onCameraError={onCameraError} />
            <strong style={{ marginTop: 14 }}>Point at the store’s QR</strong>
            <span>It scans automatically</span>
            <button
              className="scan-cta text-action"
              onClick={() => setScanning(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            className={`scanner-card ${stamped ? "scanned" : ""}`}
            onClick={startScan}
            aria-busy={claim.isPending}
          >
            <div className="scan-corners">
              {claim.isPending ? (
                <LoaderCircle size={48} className="animate-spin" />
              ) : (
                <QrCode size={58} />
              )}
            </div>
            <strong>
              {claim.isPending
                ? "Adding your stamp…"
                : stamped
                  ? "Passport stamp added!"
                  : "Scan a maker QR"}
            </strong>
            <span>
              {stamped
                ? `+${stamped.points_awarded} points · ${stamped.store_name}`
                : "Discover its maker, materials, and story"}
            </span>
            <div className="scan-cta">
              {stamped ? <Check size={18} /> : <Camera size={18} />}{" "}
              {stamped ? "Scan another" : "Open camera"}
            </div>
          </button>
        )}

        {notice && (
          <div className="pickup-note" role="alert">
            <AlertTriangle size={20} />
            <div>
              <strong>{notice}</strong>
            </div>
          </div>
        )}

        {manualOpen ? (
          <form
            className="list-stack"
            style={{ marginTop: 14 }}
            onSubmit={submitCode}
          >
            <label className="input-field">
              <KeyRound size={18} />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Store code, e.g. ABCD-EFGH"
                aria-label="Store code"
                autoCapitalize="characters"
                autoComplete="off"
              />
            </label>
            <Button type="submit" disabled={!code.trim() || claim.isPending}>
              Add stamp
            </Button>
          </form>
        ) : (
          <div style={{ marginTop: 12, textAlign: "center" }}>
            <button className="text-action" onClick={() => setManualOpen(true)}>
              No camera? Enter the store’s code
            </button>
          </div>
        )}

        {stamped && (
          <article className="maker-story">
            <img src={imageOr(stamped.image_url)} alt="" />
            <div>
              <span>Meet the maker</span>
              <h3>{stamped.maker_story_title || stamped.store_name}</h3>
              <p>{stamped.maker_story}</p>
            </div>
          </article>
        )}

        <SectionTitle
          eyebrow="Your collection"
          title="Trail stamps"
          action={
            summary.data && (
              <span className="count">
                {summary.data.stores_stamped} of {summary.data.stores_total}
              </span>
            )
          }
        />
        {stamps.isPending ? (
          <StatusCard kind="loading" title="Loading your stamps…" />
        ) : stamps.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your stamps"
            detail={loadErrorDetail(stamps.error)}
            action={
              <button className="text-action" onClick={() => stamps.refetch()}>
                Try again
              </button>
            }
          />
        ) : (
          <div className="stamp-grid">
            {stamps.data.map((store) => (
              <div
                className={`stamp ${store.stampedAt ? "" : "locked"}`}
                key={store.id}
              >
                <div>
                  {store.stampedAt ? (
                    store.name.slice(0, 1)
                  ) : (
                    <MapPin size={22} />
                  )}
                </div>
                <span>{store.name}</span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
