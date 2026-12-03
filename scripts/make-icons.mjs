// Renders the app icons from the "CT" brand mark (.brand-mark in index.css:
// forest #173f35, white Fraunces 700, leaf-shaped corner) into public/icons.
// Run: node scripts/make-icons.mjs   (uses the local Chrome, like the e2e)
import { mkdirSync } from "node:fs"
import puppeteer from "puppeteer-core"

const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const FOREST = "#173f35"
const OUT = "public/icons"

// kind "mark": the brand-mark shape on a transparent background.
// kind "full": a full-bleed forest square (maskable / Apple touch icon), with
// the letters inside the maskable safe zone.
const icons = [
  { file: "icon-192.png", size: 192, kind: "mark" },
  { file: "icon-512.png", size: 512, kind: "mark" },
  { file: "icon-maskable-512.png", size: 512, kind: "full" },
  { file: "apple-touch-icon.png", size: 180, kind: "full" },
  { file: "favicon-64.png", size: 64, kind: "mark" },
]

const page = (size, kind) => {
  // .brand-mark is 42px with radius 50% 50% 50% 14px and 15px text.
  const corner = Math.round((14 / 42) * size)
  const radius = kind === "mark" ? `50% 50% 50% ${corner}px` : "0"
  const font = Math.round((kind === "mark" ? 15 / 42 : 0.3) * size)
  return `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700&display=block" rel="stylesheet">
<style>html,body{margin:0;background:transparent}
div{width:${size}px;height:${size}px;display:grid;place-items:center;border-radius:${radius};
background:${FOREST};color:#fff;font:700 ${font}px 'Fraunces',serif}</style></head>
<body><div>CT</div></body></html>`
}

mkdirSync(OUT, { recursive: true })
const browser = await puppeteer.launch({ executablePath: CHROME })
try {
  for (const icon of icons) {
    const tab = await browser.newPage()
    await tab.setViewport({ width: icon.size, height: icon.size })
    await tab.setContent(page(icon.size, icon.kind), { waitUntil: "networkidle0" })
    await tab.evaluate(() => document.fonts.ready)
    const loaded = await tab.evaluate(() => document.fonts.check("700 20px Fraunces"))
    if (!loaded) throw new Error("Fraunces did not load")
    await tab.screenshot({ path: `${OUT}/${icon.file}`, omitBackground: true })
    await tab.close()
    console.log(`${OUT}/${icon.file}`)
  }
} finally {
  await browser.close()
}
