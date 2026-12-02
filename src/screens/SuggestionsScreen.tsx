import { useState } from "react"
import { useNavigate } from "react-router"
import { ChevronDown, Lightbulb, Send } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { firstName, useProfile } from "@/hooks/useProfile"
import { paths } from "@/lib/paths"

export function SuggestionsScreen() {
  const navigate = useNavigate()
  const profile = useProfile()
  const [submitted, setSubmitted] = useState(false)
  const [idea, setIdea] = useState("")
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Help shape Craft Trail"
        subtitle="Every good trail starts with an idea"
        goBack={() => navigate(paths.profile)}
      />
      <main className="content">
        {submitted ? (
          <div className="success-state">
            <div>
              <Lightbulb size={34} />
            </div>
            <h2>Your idea is on the trail</h2>
            <p>
              Thanks, {firstName(profile.data?.display_name)}. Our small team
              reads every suggestion and may follow up with you.
            </p>
            <Button onClick={() => navigate(paths.profile)}>
              Back to profile
            </Button>
          </div>
        ) : (
          <>
            <div className="suggestion-intro pattern">
              <Lightbulb size={26} />
              <h2>What should we make better?</h2>
              <p>
                Tell us about a feature, place, or experience you’d love to see.
              </p>
            </div>
            <label className="select-field">
              <span>Type of idea</span>
              <select defaultValue="feature">
                <option value="feature">New feature</option>
                <option value="store">Suggest a craft store</option>
                <option value="improve">Improve an experience</option>
              </select>
              <ChevronDown size={17} />
            </label>
            <label className="textarea-field">
              <span>Your idea</span>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="I wish Craft Trail could..."
              />
              <small>{idea.length}/500</small>
            </label>
            <label className="input-label">
              <span>Give it a short title</span>
              <input placeholder="e.g. Group craft trails" />
            </label>
            <label className="toggle-row standalone">
              <span>
                <strong>Contact me about this idea</strong>
                <small>We may ask a follow-up question</small>
              </span>
              <input type="checkbox" defaultChecked />
            </label>
            <Button
              className="full"
              icon={Send}
              disabled={idea.length < 10}
              onClick={() => setSubmitted(true)}
            >
              Send suggestion
            </Button>
          </>
        )}
      </main>
    </div>
  )
}
