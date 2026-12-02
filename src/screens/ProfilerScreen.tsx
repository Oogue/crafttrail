import { useState } from "react"
import { useNavigate } from "react-router"
import { Check, Route, Sparkles } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StoreCard } from "@/components/StoreCard"
import { stores } from "@/data/mock"
import { firstName, useProfile } from "@/hooks/useProfile"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function ProfilerScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const profile = useProfile()
  const [step, setStep] = useState(0)
  const [picks, setPicks] = useState<string[]>(["Textiles", "Homeware"])
  const choices = [
    "Textiles",
    "Pottery",
    "Homeware",
    "Jewelry",
    "Woodcraft",
    "Natural fibers",
  ]
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Your craft compass"
        subtitle="Personalize your trail"
        goBack={() => navigate(paths.map)}
        action={<Sparkles size={22} />}
      />
      <main className="content">
        <div className="ai-card pattern">
          <Sparkles size={24} />
          <span>Craft Trail AI</span>
          <h2>
            {step === 0
              ? "What catches your eye?"
              : `Your trail is ready, ${firstName(profile.data?.display_name)}`}
          </h2>
          <p>
            {step === 0
              ? "Choose a few interests. We’ll match you with makers, pieces, and places."
              : "Based on slow-made homeware, heritage stories, and weekend travel."}
          </p>
        </div>
        {step === 0 ? (
          <>
            <div className="choice-grid">
              {choices.map((choice) => (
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
                <input type="radio" name="style" defaultChecked />
                <span>
                  <strong>Story-first</strong>
                  <small>I value origin and tradition</small>
                </span>
              </label>
              <label>
                <input type="radio" name="style" />
                <span>
                  <strong>Design-first</strong>
                  <small>I look for a distinct aesthetic</small>
                </span>
              </label>
            </div>
            <Button className="full" icon={Sparkles} onClick={() => setStep(1)}>
              Build my recommendations
            </Button>
          </>
        ) : (
          <>
            <SectionTitle eyebrow="96% match" title="Your top recommendation" />
            <StoreCard
              store={stores[0]}
              onSelect={() => navigate(paths.explore)}
            />
            <div className="recommend-reasons">
              <span>Why this match</span>
              <p>Heritage textiles · Woman-led · Small batches · 1.2 km away</p>
            </div>
            <Button
              className="full"
              icon={Route}
              onClick={() => {
                toast("Personal trail added to your itinerary")
                navigate(paths.plan)
              }}
            >
              Add to my trail
            </Button>
          </>
        )}
      </main>
    </div>
  )
}
