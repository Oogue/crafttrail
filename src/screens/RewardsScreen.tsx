import { Gift, TicketCheck } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { useGoBack } from "@/hooks/useGoBack"
import { usePassportSummary } from "@/hooks/usePassport"
import {
  useMyRedemptions,
  useRedeemReward,
  useRewards,
} from "@/hooks/useRewards"
import { loadErrorDetail } from "@/lib/errors"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

/** Points per new store stamp (claim_stamp_for_user). */
const STAMP_POINTS = 140
/** Monthly goal shown in the "Earn more" card. */
const NEW_STORES_GOAL = 2

export function RewardsScreen() {
  const goBack = useGoBack()
  const { toast } = useAppState()
  const summary = usePassportSummary()
  const rewards = useRewards()
  const redemptions = useMyRedemptions()
  const redeem = useRedeemReward()

  const points = summary.data?.points_balance ?? 0
  const redeemedCount = (id: string) => redemptions.data?.get(id) ?? 0
  // Progress toward the cheapest reward the user can't afford yet.
  const next = rewards.data?.find(
    (r) =>
      r.cost_points > points && (r.repeatable || redeemedCount(r.id) === 0),
  )
  const newStores = summary.data?.new_stores_this_month ?? 0

  const onRedeem = (rewardId: string, title: string) => {
    redeem.mutate(rewardId, {
      onSuccess: (result) => {
        if (result.status === "redeemed") toast(`${title} added to your wallet`)
        else if (result.status === "insufficient_points")
          toast(`You need ${result.points_needed} more points for this reward`)
        else if (result.status === "already_redeemed")
          toast("You’ve already claimed this reward")
        else toast("This reward isn’t available any more")
      },
      onError: (error) => toast(`Couldn’t redeem. ${loadErrorDetail(error)}`),
    })
  }

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Rewards"
        subtitle="Good visits go further"
        goBack={() => goBack(paths.profile)}
        action={<TicketCheck size={22} />}
      />
      <main className="content">
        <div className="reward-balance pattern">
          <small>Available balance</small>
          <strong>{summary.data ? points.toLocaleString() : "…"}</strong>
          <span>trail points</span>
          <div className="progress-track">
            <i
              style={{
                width: `${
                  next ? Math.min(100, (points / next.cost_points) * 100) : 100
                }%`,
              }}
            />
          </div>
          <p>
            {next
              ? `${(next.cost_points - points).toLocaleString()} points until ${next.title}`
              : "You can redeem every available reward"}
          </p>
        </div>
        <SectionTitle eyebrow="Your perks" title="Redeem something special" />
        {rewards.isPending || redemptions.isPending ? (
          <StatusCard kind="loading" title="Loading rewards…" />
        ) : rewards.isError || redemptions.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load rewards"
            detail={loadErrorDetail(rewards.error ?? redemptions.error)}
            action={
              <button
                className="text-action"
                onClick={() => {
                  rewards.refetch()
                  redemptions.refetch()
                }}
              >
                Try again
              </button>
            }
          />
        ) : rewards.data.length === 0 ? (
          <StatusCard
            kind="empty"
            title="No rewards right now"
            detail="Check back soon."
          />
        ) : (
          <div className="perk-list">
            {rewards.data.map((reward) => {
              const times = redeemedCount(reward.id)
              const isClaimed = !reward.repeatable && times > 0
              const short = reward.cost_points - points
              const busy = redeem.isPending && redeem.variables === reward.id
              return (
                <article key={reward.id}>
                  <div className="perk-cost">
                    <Gift size={19} />
                    <strong>{reward.cost_points}</strong>
                    <span>pts</span>
                  </div>
                  <div>
                    <h3>{reward.title}</h3>
                    <p>
                      {reward.note}
                      {reward.repeatable &&
                        times > 0 &&
                        ` · Redeemed ${times} ${
                          times === 1 ? "time" : "times"
                        }`}
                      {!isClaimed &&
                        short > 0 &&
                        ` · ${short} more points needed`}
                    </p>
                  </div>
                  <Button
                    variant={isClaimed ? "ghost" : "secondary"}
                    disabled={isClaimed || short > 0 || redeem.isPending}
                    onClick={() => onRedeem(reward.id, reward.title)}
                  >
                    {isClaimed
                      ? "Claimed"
                      : busy
                        ? "Redeeming…"
                        : times > 0
                          ? "Redeem again"
                          : "Redeem"}
                  </Button>
                </article>
              )
            })}
          </div>
        )}
        <div className="earn-card">
          <span>Earn more</span>
          <h3>Visit {NEW_STORES_GOAL} new stores this month</h3>
          <p>Each new store stamp adds {STAMP_POINTS} points.</p>
          <div className="mini-progress">
            <i
              style={{
                width: `${Math.min(100, (newStores / NEW_STORES_GOAL) * 100)}%`,
              }}
            />
          </div>
          <small>
            {Math.min(newStores, NEW_STORES_GOAL)} of {NEW_STORES_GOAL} new
            stores this month
          </small>
        </div>
      </main>
    </div>
  )
}
