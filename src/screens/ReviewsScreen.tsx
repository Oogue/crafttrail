import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { Camera, Check, Plus, Star } from "lucide-react"
import { Button } from "@/components/Button"
import { ScreenHeader } from "@/components/ScreenHeader"
import { images } from "@/data/mock"
import { useReviewTarget } from "@/hooks/useReviewTarget"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

export function ReviewsScreen() {
  const navigate = useNavigate()
  const { toast } = useAppState()
  const [params] = useSearchParams()
  // Batch 4B replaces the remaining sample content (list, submit, default).
  const target = useReviewTarget(params.get("product"), params.get("store"))
  const [rating, setRating] = useState(0)
  const [review, setReview] = useState("")
  const [submitted, setSubmitted] = useState(false)
  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Share your visit"
        subtitle="Help the craft community grow"
        goBack={() => navigate(paths.profile)}
      />
      <main className="content">
        {submitted ? (
          <div className="success-state">
            <div>
              <Check size={34} />
            </div>
            <h2>Salamat for sharing!</h2>
            <p>Your review helps thoughtful shoppers discover local makers.</p>
            <Button onClick={() => navigate(paths.profile)}>Done</Button>
          </div>
        ) : (
          <>
            <article className="review-store">
              <img src={target.data?.image ?? images.textiles} alt="" />
              <div>
                <span>Reviewing</span>
                <h3>{target.data?.title ?? "Habi at Kultura"}</h3>
                <p>{target.data?.subtitle ?? "Visited today · Makati"}</p>
              </div>
            </article>
            <div className="rating-block">
              <h2>How was your experience?</h2>
              <div>
                {[1, 2, 3, 4, 5].map((value) => (
                  <button onClick={() => setRating(value)} key={value}>
                    <Star
                      size={32}
                      fill={value <= rating ? "currentColor" : "none"}
                    />
                  </button>
                ))}
              </div>
              <span>
                {rating === 5
                  ? "Wonderful!"
                  : rating
                    ? "Thanks for rating"
                    : "Tap a star to rate"}
              </span>
            </div>
            <label className="textarea-field">
              <span>Tell us about your visit</span>
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="What stood out? What did you discover?"
              />
              <small>{review.length}/300</small>
            </label>
            <button
              className="photo-add"
              onClick={() => toast("Photo picker simulated")}
            >
              <Camera size={21} />
              <span>
                <strong>Add photos</strong>
                <small>Show the craft and store, not people</small>
              </span>
              <Plus size={18} />
            </button>
            <Button
              className="full"
              disabled={!rating || review.length < 10}
              onClick={() => setSubmitted(true)}
            >
              Publish review
            </Button>
          </>
        )}
      </main>
    </div>
  )
}
