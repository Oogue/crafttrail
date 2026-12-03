import { useState } from "react"
import { useNavigate } from "react-router"
import { Check, Route, Sparkles } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { StoreCard } from "@/components/StoreCard"
import { craftCategories } from "@/data/places"
import { useAddStop } from "@/hooks/useItinerary"
import { firstName, useProfile, useUpdatePreferences } from "@/hooks/useProfile"
import {
  toStoreCard,
  useSearchStores,
  type StoreResult,
} from "@/hooks/useStores"
import { loadErrorDetail } from "@/lib/errors"
import { km } from "@/lib/format"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

type Style = "story" | "design"

type Ranked = {
  store: StoreResult
  matched: string[]
  /** Share of the user's picks covered by the store's tags (0..1). */
  score: number
}

/** Rank stores by how many of the picks their tags cover (no AI). */
function rankStores(
  stores: StoreResult[],
  picks: string[],
  style: Style,
): Ranked[] {
  const wanted = picks.map((p) => p.toLowerCase())
  return stores
    .map((store) => {
      const tags = store.tags.map((t) => t.toLowerCase())
      const matched = picks.filter((_, i) => tags.includes(wanted[i]!))
      return {
        store,
        matched,
        score: picks.length ? matched.length / picks.length : 0,
      }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      // Tie-breaker from the shopping style.
      if (style === "story") {
        const av = a.store.verification_status === "verified" ? 1 : 0
        const bv = b.store.verification_status === "verified" ? 1 : 0
        if (bv !== av) return bv - av
      } else if (Number(b.store.rating) !== Number(a.store.rating)) {
        return Number(b.store.rating) - Number(a.store.rating)
      }
      return (a.store.distance_km ?? 0) - (b.store.distance_km ?? 0)
    })
}

export function ProfilerScreen() {
  const navigate = useNavigate()
  const profile = useProfile()
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Your craft compass"
        subtitle="Personalize your trail"
        goBack={() => navigate(paths.map)}
        action={<Sparkles size={22} />}
      />
      <main className="content">
        {profile.isPending ? (
          <StatusCard kind="loading" title="Loading your picks…" />
        ) : profile.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your profile"
            detail={loadErrorDetail(profile.error)}
            action={
              <button className="text-action" onClick={() => profile.refetch()}>
                Try again
              </button>
            }
          />
        ) : (
          <Compass
            name={firstName(profile.data.display_name)}
            savedPicks={profile.data.interests}
            savedStyle={profile.data.shopping_style as Style}
          />
        )}
      </main>
    </div>
  )
}

function Compass({
  name,
  savedPicks,
  savedStyle,
}: {
  name: string
  savedPicks: string[]
  savedStyle: Style
}) {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const stores = useSearchStores()
  const save = useUpdatePreferences()
  const addStop = useAddStop()
  const [step, setStep] = useState(0)
  const [picks, setPicks] = useState<string[]>(savedPicks)
  const [style, setStyle] = useState<Style>(savedStyle)
  const ranked = rankStores(stores.data ?? [], picks, style)
  const top = ranked[0]

  const build = () => {
    if (!picks.length) return
    save.mutate({ interests: picks, shopping_style: style }, {
      onSuccess: () => setStep(1),
      onError: (e) => toast(`Couldn’t save your picks. ${loadErrorDetail(e)}`),
    })
  }

  const addToTrail = () => {
    if (!top) return
    addStop.mutate(top.store.id, {
      onSuccess: () => {
        toast(`${top.store.name} added to your trail`)
        navigate(paths.plan)
      },
      onError: (e) =>
        toast(`Couldn’t add to your trail. ${loadErrorDetail(e)}`),
    })
  }

  return (
    <>
      <div className="ai-card pattern">
        <Sparkles size={24} />
        <span>Craft Trail picks</span>
        <h2>
          {step === 0
            ? "What catches your eye?"
            : `Your trail is ready, ${name}`}
        </h2>
        <p>
          {step === 0
            ? "Choose a few interests. We’ll match you with makers, pieces, and places."
            : `Based on ${picks.join(", ").toLowerCase()}.`}
        </p>
      </div>
      {step === 0 ? (
        <>
          <div className="choice-grid">
            {craftCategories.map((choice) => (
              <button
                key={choice}
                className={picks.includes(choice) ? "selected" : ""}
                onClick={() =>
                  setPicks((current) =>
                    current.includes(choice)
                      ? current.filter((item) => item !== choice)
                      : [...current, choice],
                  )
                }
              >
                <span>{choice.slice(0, 1)}</span>
                {choice}
                {picks.includes(choice) && <Check size={16} />}
              </button>
            ))}
          </div>
          <SectionTitle title="Your shopping style" />
          <div className="option-stack">
            <label>
              <input
                type="radio"
                name="style"
                checked={style === "story"}
                onChange={() => setStyle("story")}
              />
              <span>
                <strong>Story-first</strong>
                <small>I value origin and tradition</small>
              </span>
            </label>
            <label>
              <input
                type="radio"
                name="style"
                checked={style === "design"}
                onChange={() => setStyle("design")}
              />
              <span>
                <strong>Design-first</strong>
                <small>I look for a distinct aesthetic</small>
              </span>
            </label>
          </div>
          {picks.length === 0 && (
            <div className="recommend-reasons" role="status">
              <span>Choose first</span>
              <p>Pick at least one craft so we can match you with makers.</p>
            </div>
          )}
          <Button
            className="full"
            icon={Sparkles}
            disabled={!picks.length || save.isPending}
            onClick={build}
          >
            {save.isPending ? "Saving your picks…" : "Build my recommendations"}
          </Button>
        </>
      ) : stores.isPending ? (
        <StatusCard kind="loading" title="Finding your makers…" />
      ) : stores.isError ? (
        <StatusCard
          kind="error"
          title="Couldn’t load stores"
          detail={loadErrorDetail(stores.error)}
          action={
            <button className="text-action" onClick={() => stores.refetch()}>
              Try again
            </button>
          }
        />
      ) : !top ? (
        <StatusCard
          kind="empty"
          title="No makers match these crafts yet"
          detail="Try adding another craft."
          action={
            <button className="text-action" onClick={() => setStep(0)}>
              Change my picks
            </button>
          }
        />
      ) : (
        <>
          <SectionTitle
            eyebrow={`${Math.round(top.score * 100)}% match`}
            title="Your top recommendation"
          />
          <StoreCard
            store={toStoreCard(top.store)}
            onSelect={() =>
              navigate(paths.exploreWith({ store: top.store.id }))
            }
          />
          <div className="recommend-reasons">
            <span>Why this match</span>
            <p>
              {[
                ...top.matched,
                top.store.city,
                km(top.store.distance_km) &&
                  `${km(top.store.distance_km)} away`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <Button
            className="full"
            icon={Route}
            disabled={addStop.isPending}
            onClick={addToTrail}
          >
            Add to my trail
          </Button>
          <div style={{ marginTop: 12, textAlign: "center" }}>
            <button className="text-action" onClick={() => setStep(0)}>
              Change my picks
            </button>
          </div>
        </>
      )}
    </>
  )
}
