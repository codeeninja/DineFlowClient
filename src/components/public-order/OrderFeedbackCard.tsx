import { useState } from 'react'
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useSubmitOrderFeedback } from '@/hooks/usePublicOrder'
import { cn } from '@/lib/utils'

interface OrderFeedbackCardProps {
  orderId: string
  onSubmitted: () => void
}

/**
 * Simple 1-5 star rating + optional comment for a served order. Shown by
 * OrderStubPage only once per order per browser session (tracked via
 * sessionStorage, key `dineflow:feedback:${orderId}` - see OrderStubPage.tsx)
 * so a customer isn't asked again after refreshing the status page. This
 * public customer page deliberately does NOT use toasts (that system is
 * scoped to the staff dashboard only) - success is shown inline instead,
 * same convention as the `placeOrder.isError` red-banner pattern elsewhere
 * on this page.
 */
export function OrderFeedbackCard({ orderId, onSubmitted }: OrderFeedbackCardProps) {
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const submitFeedback = useSubmitOrderFeedback()

  const displayRating = hoverRating || rating

  function handleSubmit() {
    if (rating < 1) return
    submitFeedback.mutate(
      { orderId, payload: { rating, comment: comment.trim() || undefined } },
      { onSuccess: onSubmitted },
    )
  }

  return (
    <div className="rounded-xl border border-border/60 bg-secondary/30 p-3.5">
      <p className="text-sm font-semibold">How was your order?</p>
      <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} star${value === 1 ? '' : 's'}`}
            onMouseEnter={() => setHoverRating(value)}
            onMouseLeave={() => setHoverRating(0)}
            onClick={() => setRating(value)}
            className="p-0.5"
          >
            <Star
              className={cn(
                'h-7 w-7 transition-colors',
                value <= displayRating ? 'fill-primary text-primary' : 'fill-none text-muted-foreground/40',
              )}
            />
          </button>
        ))}
      </div>

      <Textarea
        className="mt-3 min-h-[64px] text-sm"
        placeholder="Tell us more (optional)"
        maxLength={500}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />

      {submitFeedback.isError && (
        <p className="mt-2 rounded-lg bg-destructive/10 p-2.5 text-xs text-destructive">
          Something went wrong submitting your feedback. Please try again.
        </p>
      )}

      <Button
        className="mt-3 h-10 w-full font-semibold"
        disabled={rating < 1 || submitFeedback.isPending}
        onClick={handleSubmit}
      >
        {submitFeedback.isPending ? 'Submitting...' : 'Submit feedback'}
      </Button>
    </div>
  )
}

export default OrderFeedbackCard
