import QRCode from "qrcode"

/** Public address of the app (deploy URL), without a trailing slash. */
export const siteUrl = () =>
  (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, "")

/** The link a store's QR encodes: opening it on a phone stamps the passport. */
export const passportLink = (code: string) =>
  `${siteUrl()}/passport?code=${code}`

/** "ABCDEFGH" -> "ABCD-EFGH" */
export const formatStoreCode = (code: string) =>
  `${code.slice(0, 4)}-${code.slice(4)}`

export const QR_OPTIONS = {
  errorCorrectionLevel: "M" as const,
  margin: 1,
  width: 480,
  color: { dark: "#173f35", light: "#ffffff" },
}

export const qrDataUrl = (code: string) =>
  QRCode.toDataURL(passportLink(code), QR_OPTIONS)

/** A printable PNG: store name, QR, code and a one-line instruction. */
export async function downloadQrPng(storeName: string, code: string) {
  const qr = new Image()
  qr.src = await qrDataUrl(code)
  await qr.decode()
  const canvas = document.createElement("canvas")
  canvas.width = 600
  canvas.height = 780
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = "#173f35"
  ctx.textAlign = "center"
  ctx.font = "700 20px sans-serif"
  ctx.fillText("CRAFT TRAIL PARTNER", 300, 60)
  ctx.font = "700 38px Georgia, serif"
  ctx.fillText(storeName, 300, 110, 540)
  ctx.drawImage(qr, 60, 140, 480, 480)
  ctx.font = "700 30px monospace"
  ctx.fillText(formatStoreCode(code), 300, 670)
  ctx.font = "20px sans-serif"
  ctx.fillStyle = "#6d7872"
  ctx.fillText("Scan with your phone camera to collect a stamp", 300, 715)
  const link = document.createElement("a")
  link.href = canvas.toDataURL("image/png")
  link.download = `${storeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-craft-trail-qr.png`
  document.body.appendChild(link)
  link.click()
  link.remove()
}
