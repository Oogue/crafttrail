import { type ReactNode } from "react"
import { ShieldCheck } from "lucide-react"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { useGoBack } from "@/hooks/useGoBack"
import { paths } from "@/lib/paths"

/** Filled in before public launch (see README, deploy checklist). */
const CONTACT = "[privacy contact email]"
const UPDATED = "3 December 2026"

type SectionProps = {
  title: string
  children: ReactNode
}

function Section({ title, children }: SectionProps) {
  return (
    <section>
      <SectionTitle eyebrow="Privacy" title={title} />
      <div className="quiet-card" style={{ marginTop: 0 }}>
        <div>{children}</div>
      </div>
    </section>
  )
}

export function PrivacyScreen() {
  const goBack = useGoBack()
  return (
    <div className="screen scroll-screen" style={{ bottom: 0 }}>
      <ScreenHeader
        title="Privacy Notice"
        subtitle={`Updated ${UPDATED}`}
        goBack={() => goBack(paths.login)}
        action={<ShieldCheck size={22} />}
      />
      <main className="content">
        <div className="quiet-card">
          <div>
            <p style={{ marginTop: 0 }}>
              Craft Trail helps you discover Filipino craft makers, collect
              passport stamps and plan visits. This notice explains what
              personal data we collect and your rights under the Data Privacy
              Act of 2012 (Republic Act No. 10173).
            </p>
          </div>
        </div>

        <Section title="What we collect">
          <p>
            • Account: your email address, your name, and whether you are a
            buyer or a seller. Passwords are stored only as a secure hash.
          </p>
          <p>
            • Preferences: the craft interests and shopping style you choose,
            and your alert settings.
          </p>
          <p>
            • Activity: passport stamps and points, rewards you redeem,
            favorites, reservations, event RSVPs and trail plans.
          </p>
          <p>
            • Messages between you and stores, and reviews you post (with any
            photo).
          </p>
          <p>
            • Sellers also: store details, products, events, and the maker
            details and workshop photo sent for verification.
          </p>
        </Section>

        <Section title="Your location">
          <p>
            If you allow it, the app uses your device’s location to show stores
            near you. When you open the map or search, your coordinates are sent
            to our server only to calculate distances to stores. They are not
            saved.
          </p>
          <p>
            If you tap Directions, the store’s location is passed to Google
            Maps; if you tap Start trail, your current location and your trail
            stops are passed to Google Maps. Google Maps opens in a new tab
            under Google’s own privacy policy.
          </p>
          <p>
            You can turn location off in your browser at any time; the map then
            starts in Makati.
          </p>
        </Section>

        <Section title="Why we use it">
          <p>
            To run your account, show stores and products near you, award stamps
            and points, deliver messages, show reviews, and let sellers manage
            their store. We do not sell your data or use it for advertising.
          </p>
        </Section>

        <Section title="Who can see it">
          <p>• Other users see your name on reviews you post.</p>
          <p>• A store you message sees your name and your messages.</p>
          <p>
            • Sellers see totals for their store (visits, scans), not who
            scanned.
          </p>
          <p>
            • Our service providers: Supabase (database, sign-in and file
            storage; servers in Singapore) and Vercel (hosts the app).
            OpenStreetMap (map tiles), Google Fonts and Unsplash (sample photos)
            receive your IP address when your browser loads from them.
          </p>
        </Section>

        <Section title="How long we keep it">
          <p>
            For as long as you have an account. When you ask us to delete your
            account, we delete your profile and personal data within 30 days.
          </p>
        </Section>

        <Section title="Your rights">
          <p>
            You can ask to access, correct or delete your data, object to its
            use, or get a copy. You can change your name and interests in
            Settings. To delete your account, email {CONTACT} from the address
            you signed up with.
          </p>
          <p>
            If you are not satisfied, you can complain to the National Privacy
            Commission (privacy.gov.ph).
          </p>
        </Section>

        <Section title="Contact">
          <p>{CONTACT}</p>
        </Section>
      </main>
    </div>
  )
}
