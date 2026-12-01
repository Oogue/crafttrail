import { useState } from "react"
import { Gift, TicketCheck } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { type Screen } from "@/types"

export function RewardsScreen({
  navigate,
  toast,
  points,
  setPoints,
  backTo,
}: {
  navigate: (s: Screen) => void
  toast: (m: string) => void
  points: number
  setPoints: (points: number) => void
  backTo: "passport" | "more"
}) {
  const [redeemed, setRedeemed] = useState<string[]>([])
  const perks = [
    {
      points: 500,
      title: "₱100 off any craft",
      note: "At participating stores",
    },
    {
      points: 800,
      title: "Free workshop seat",
      note: "Selected community classes",
    },
    {
      points: 1200,
      title: "Artisan gift wrap",
      note: "Handmade paper and twine",
    },
  ]
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Rewards"
        subtitle="Good visits go further"
        goBack={() => navigate(backTo)}
        action={<TicketCheck size={22} />}
      />
      <main className="content">
        <div className="reward-balance pattern">
          <small>Available balance</small>
          <strong>{points.toLocaleString()}</strong>
          <span>trail points</span>
          <div className="progress-track">
            <i style={{ width: `${Math.min(100, (points / 1500) * 100)}%` }} />
          </div>
          <p>{Math.max(0, 1500 - points)} points until your next bonus stamp</p>
        </div>
        <SectionTitle eyebrow="Your perks" title="Redeem something special" />
        <div className="perk-list">
          {perks.map((perk) => (
            <article key={perk.title}>
              <div className="perk-cost">
                <Gift size={19} />
                <strong>{perk.points}</strong>
                <span>pts</span>
              </div>
              <div>
                <h3>{perk.title}</h3>
                <p>{perk.note}</p>
              </div>
              <Button
                variant={redeemed.includes(perk.title) ? "ghost" : "secondary"}
                disabled={redeemed.includes(perk.title) || points < perk.points}
                onClick={() => {
                  setRedeemed([...redeemed, perk.title])
                  setPoints(points - perk.points)
                  toast(`${perk.title} added to your wallet`)
                }}
              >
                {redeemed.includes(perk.title) ? "Claimed" : "Redeem"}
              </Button>
            </article>
          ))}
        </div>
        <div className="earn-card">
          <span>Earn more</span>
          <h3>Visit 2 new stores this month</h3>
          <p>Get a 300-point explorer bonus.</p>
          <div className="mini-progress">
            <i />
          </div>
          <small>1 of 2 visits complete</small>
        </div>
      </main>
    </div>
  )
}
