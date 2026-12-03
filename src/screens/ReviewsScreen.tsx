import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { Check, QrCode, Star } from "lucide-react"
import { useAuth } from "@/auth/authContext"
import { Button } from "@/components/Button"
import { ImageUpload } from "@/components/ImageUpload"
import { ScreenHeader } from "@/components/ScreenHeader"
import { SectionTitle } from "@/components/SectionTitle"
import { StatusCard } from "@/components/StatusCard"
import { useGoBack } from "@/hooks/useGoBack"
import { useReviewTarget, type ReviewTarget } from "@/hooks/useReviewTarget"
import {
  useCanReview,
  useDeleteReview,
  useLastStampedStore,
  useReviews,
  useSaveReview,
} from "@/hooks/useReviews"
import { loadErrorDetail } from "@/lib/errors"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"
import { imageOr } from "@/lib/images"

const MIN_LENGTH = 10
const MAX_LENGTH = 300

type Review = NonNullable<ReturnType<typeof useReviews>["data"]>[number]

export function ReviewsScreen() {
  const navigate = useNavigate()
  const goBack = useGoBack()
  const [params] = useSearchParams()
  const productId = params.get("product")
  // From the Profile menu (no target): the store you visited most recently.
  const lastStore = useLastStampedStore()
  const storeId =
    params.get("store") ?? (productId ? null : (lastStore.data ?? null))
  const target = useReviewTarget(productId, storeId)
  const [submitted, setSubmitted] = useState(false)

  const noTargetYet = !productId && !params.get("store")
  const waitingForDefault = noTargetYet && lastStore.isPending

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title="Share your visit"
        subtitle="Help the craft community grow"
        goBack={() => goBack(paths.profile)}
      />
      <main className="content">
        {submitted ? (
          <div className="success-state">
            <div>
              <Check size={34} />
            </div>
            <h2>Salamat for sharing!</h2>
            <p>Your review helps thoughtful shoppers discover local makers.</p>
            <Button onClick={() => goBack(paths.profile)}>Done</Button>
          </div>
        ) : waitingForDefault ||
          (target.isPending && Boolean(productId || storeId)) ? (
          <StatusCard kind="loading" title="Loading…" />
        ) : noTargetYet && !lastStore.data ? (
          <StatusCard
            kind="empty"
            title="Scan a store’s QR to leave a review"
            detail="Reviews come from visitors with a passport stamp."
            action={
              <button
                className="text-action"
                onClick={() => navigate(paths.passport)}
              >
                Open my passport
              </button>
            }
          />
        ) : target.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load this page"
            detail={loadErrorDetail(target.error)}
            action={
              <button className="text-action" onClick={() => target.refetch()}>
                Try again
              </button>
            }
          />
        ) : !target.data ? (
          <StatusCard
            kind="empty"
            title="This store or piece is no longer listed"
            action={
              <button
                className="text-action"
                onClick={() => navigate(paths.explore)}
              >
                Back to Explore
              </button>
            }
          />
        ) : (
          <ReviewsFor
            target={target.data}
            onSubmitted={() => setSubmitted(true)}
          />
        )}
      </main>
    </div>
  )
}

function ReviewsFor({
  target,
  onSubmitted,
}: {
  target: ReviewTarget
  onSubmitted: () => void
}) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const scope = { storeId: target.storeId, productId: target.productId }
  const reviews = useReviews(scope)
  const canReview = useCanReview(target.storeId)
  // Your one review for exactly this target (store review or product review).
  const mine = reviews.data?.find(
    (r) => r.user_id === user?.id && r.product_id === target.productId,
  )

  return (
    <>
      <article className="review-store">
        <img src={imageOr(target.image)} alt="" />
        <div>
          <span>Reviewing</span>
          <h3>{target.title}</h3>
          <p>{target.subtitle}</p>
        </div>
      </article>

      {canReview.isPending || reviews.isPending ? (
        <StatusCard kind="loading" title="Loading…" />
      ) : canReview.data ? (
        <ReviewForm
          key={mine?.id ?? "new"}
          target={target}
          existing={mine ?? null}
          onSubmitted={onSubmitted}
        />
      ) : (
        <div className="pickup-note" role="note">
          <QrCode size={20} />
          <div>
            <strong>Scan this store’s QR to leave a review</strong>
            <p>
              Reviews come from visitors with a passport stamp.{" "}
              <button
                className="text-action"
                onClick={() => navigate(paths.passport)}
              >
                Open my passport
              </button>
            </p>
          </div>
        </div>
      )}

      <SectionTitle
        eyebrow="From visitors"
        title="What people say"
        action={
          reviews.data && (
            <span className="count">{reviews.data.length} reviews</span>
          )
        }
      />
      {reviews.isPending ? (
        <StatusCard kind="loading" title="Loading reviews…" />
      ) : reviews.isError ? (
        <StatusCard
          kind="error"
          title="Couldn’t load reviews"
          detail={loadErrorDetail(reviews.error)}
          action={
            <button className="text-action" onClick={() => reviews.refetch()}>
              Try again
            </button>
          }
        />
      ) : reviews.data.length === 0 ? (
        <StatusCard
          kind="empty"
          title="No reviews yet"
          detail="Visitors who stamp here can share theirs."
        />
      ) : (
        <div className="list-stack">
          {reviews.data.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              showProduct={!target.productId}
            />
          ))}
        </div>
      )}
    </>
  )
}

type ReviewCardProps = {
  review: Review
  showProduct: boolean
}

function ReviewCard({ review, showProduct }: ReviewCardProps) {
  const date = new Date(review.created_at).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
  return (
    <article className="store-card compact review-card">
      {review.photo_url && (
        <img src={review.photo_url} alt="Photo from this visit" />
      )}
      <div className="store-card-body">
        {review.verified_visit && (
          <div className="verified">
            <Check size={11} /> Verified visit
          </div>
        )}
        <h3>{review.author}</h3>
        <p>
          {showProduct && review.products?.name
            ? `On ${review.products.name}: `
            : ""}
          {review.body}
        </p>
        <div className="meta-row">
          <span>{date}</span>
          <span>
            <Star size={13} fill="currentColor" /> {review.rating}
          </span>
        </div>
      </div>
    </article>
  )
}

function ReviewForm({
  target,
  existing,
  onSubmitted,
}: {
  target: ReviewTarget
  existing: Review | null
  onSubmitted: () => void
}) {
  const { toast } = useAppState()
  const save = useSaveReview()
  const remove = useDeleteReview()
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [review, setReview] = useState(existing?.body ?? "")
  const [photo, setPhoto] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const valid = rating > 0 && review.trim().length >= MIN_LENGTH
  const busy = save.isPending || remove.isPending

  const publish = () => {
    save.mutate(
      {
        scope: { storeId: target.storeId, productId: target.productId },
        existingId: existing?.id ?? null,
        existingPhotoUrl: existing?.photo_url ?? null,
        rating,
        body: review,
        photo: photo ?? (removePhoto ? "remove" : null),
      },
      { onSuccess: onSubmitted },
    )
  }

  const deleteReview = () => {
    if (!existing || !window.confirm("Delete your review?")) return
    remove.mutate({ id: existing.id, photoUrl: existing.photo_url }, {
      onSuccess: () => toast("Your review was deleted"),
    })
  }

  const saveError = save.error as { code?: string } | null
  const errorText = save.isError
    ? saveError?.code === "23505"
      ? "You’ve already reviewed this. Edit your review instead."
      : saveError?.code === "42501"
        ? "Only visitors with a stamp here can review."
        : `Couldn’t save your review. ${loadErrorDetail(save.error)}`
    : remove.isError
      ? `Couldn’t delete your review. ${loadErrorDetail(remove.error)}`
      : null

  return (
    <>
      <div className="rating-block">
        <h2>{existing ? "Update your review" : "How was your experience?"}</h2>
        <div>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              onClick={() => setRating(value)}
              key={value}
              aria-label={`${value} star${value > 1 ? "s" : ""}`}
            >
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
          onChange={(e) => setReview(e.target.value.slice(0, MAX_LENGTH))}
          placeholder="What stood out? What did you discover?"
          maxLength={MAX_LENGTH}
        />
        <small>
          {review.length}/{MAX_LENGTH}
        </small>
      </label>
      <ImageUpload
        title="Add a photo"
        hint="Show the craft and store, not people"
        file={photo}
        hasExisting={Boolean(existing?.photo_url) && !removePhoto}
        onChange={(file) => {
          setPhoto(file)
          setRemovePhoto(false)
        }}
      />
      {(photo || (existing?.photo_url && !removePhoto)) && (
        <button
          className="text-action"
          style={{ marginTop: 8 }}
          onClick={() => {
            setPhoto(null)
            setRemovePhoto(true)
          }}
        >
          Remove photo
        </button>
      )}
      {errorText && (
        <div className="pickup-note" role="alert">
          <QrCode size={20} />
          <div>
            <strong>{errorText}</strong>
          </div>
        </div>
      )}
      <Button className="full" disabled={!valid || busy} onClick={publish}>
        {save.isPending
          ? "Publishing…"
          : existing
            ? "Update review"
            : "Publish review"}
      </Button>
      {existing && (
        <div style={{ marginTop: 12, textAlign: "center" }}>
          <button
            className="text-action"
            onClick={deleteReview}
            disabled={busy}
          >
            {remove.isPending ? "Deleting…" : "Delete my review"}
          </button>
        </div>
      )}
    </>
  )
}
