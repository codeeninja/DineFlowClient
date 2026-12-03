import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, Mic, MicOff, Minus, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { publicMenuApi, type ParsedVoiceOrderItem } from '@/lib/api'
import { useCartStore } from '@/store/cartStore'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// The Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) is
// native browser functionality - no external library or API key needed for
// the speech-to-text transcription itself. It isn't in TypeScript's DOM lib
// (non-standard / vendor-prefixed), so the minimal shape this component
// actually uses is declared here rather than pulling in a dependency for it.
// ---------------------------------------------------------------------------

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: { transcript: string }
  length: number
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  return window.SpeechRecognition ?? window.webkitSpeechRecognition
}

type Phase = 'idle' | 'listening' | 'processing' | 'review' | 'error'

interface ReviewLine extends ParsedVoiceOrderItem {
  checked: boolean
}

/**
 * Floating mic button for the customer-facing QR ordering menu step. Speaks
 * -> browser transcribes locally (no server round-trip for that part) ->
 * transcript is sent to the public voice-order-parsing endpoint -> parsed
 * results are shown as a REVIEW step the customer must confirm before
 * anything is added to the cart. Degrades completely gracefully: an
 * unsupported browser, a denied mic permission, or a failed parse all just
 * show a message and leave the normal tap-to-browse flow untouched.
 */
export function VoiceOrderButton({ restaurantId }: { restaurantId: string | undefined }) {
  const supported = !!getSpeechRecognitionCtor()
  const [phase, setPhase] = useState<Phase>('idle')
  const [heardText, setHeardText] = useState('')
  const [reviewLines, setReviewLines] = useState<ReviewLine[]>([])
  const [unmatched, setUnmatched] = useState<string[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const addLine = useCartStore((s) => s.addLine)

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
    }
  }, [])

  async function parseTranscript(text: string) {
    if (!restaurantId) return
    setPhase('processing')
    try {
      const res = await publicMenuApi.parseVoiceOrder(restaurantId, text)
      const { matched, unmatched: um } = res.data
      if (matched.length === 0 && um.length === 0) {
        setErrorMessage("We couldn't make out an order in that - please try again or browse the menu.")
        setPhase('error')
        return
      }
      setReviewLines(matched.map((m) => ({ ...m, checked: true })))
      setUnmatched(um)
      setPhase('review')
    } catch {
      setErrorMessage("Couldn't process that right now - please browse the menu instead.")
      setPhase('error')
    }
  }

  function startListening() {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) return
    setErrorMessage(null)
    setHeardText('')
    setReviewLines([])
    setUnmatched([])

    const recognition = new Ctor()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.continuous = false

    recognition.onresult = (event) => {
      const results = Array.from(event.results)
      const text = results
        .map((r) => r[0]?.transcript ?? '')
        .join(' ')
        .trim()
      setHeardText(text)
      if (text) {
        void parseTranscript(text)
      } else {
        setErrorMessage("Didn't catch that - please try again.")
        setPhase('error')
      }
    }
    recognition.onerror = (event) => {
      const reason =
        event.error === 'not-allowed' || event.error === 'permission-denied' || event.error === 'service-not-allowed'
          ? 'Microphone access was denied - please allow microphone access, or browse the menu instead.'
          : "Couldn't hear you clearly - please try again or browse the menu instead."
      setErrorMessage(reason)
      setPhase('error')
    }
    recognition.onend = () => {
      // If recognition ended with no result/error ever firing (e.g. the
      // customer tapped mic then stayed silent), fall back to idle rather
      // than getting stuck on a "listening" spinner forever.
      setPhase((current) => (current === 'listening' ? 'idle' : current))
    }

    recognitionRef.current = recognition
    setPhase('listening')
    try {
      recognition.start()
    } catch {
      setErrorMessage("Couldn't start voice ordering - please browse the menu instead.")
      setPhase('error')
    }
  }

  function stopListening() {
    recognitionRef.current?.stop()
  }

  function reset() {
    recognitionRef.current?.abort()
    setPhase('idle')
    setHeardText('')
    setReviewLines([])
    setUnmatched([])
    setErrorMessage(null)
  }

  function toggleLine(menuItemId: string) {
    setReviewLines((lines) => lines.map((l) => (l.menuItemId === menuItemId ? { ...l, checked: !l.checked } : l)))
  }

  function adjustQuantity(menuItemId: string, delta: number) {
    setReviewLines((lines) =>
      lines.map((l) => (l.menuItemId === menuItemId ? { ...l, quantity: Math.max(1, l.quantity + delta) } : l)),
    )
  }

  function handleAddToCart() {
    for (const line of reviewLines) {
      if (!line.checked) continue
      addLine({
        menuItemId: line.menuItemId,
        name: line.name,
        basePrice: line.basePrice,
        variantId: undefined,
        variantName: undefined,
        variantDelta: 0,
        addonIds: [],
        addonNames: [],
        addonsTotal: 0,
        quantity: line.quantity,
        specialInstructions: '',
      })
    }
    reset()
  }

  if (phase === 'idle') {
    return (
      <button
        type="button"
        onClick={supported ? startListening : undefined}
        disabled={!supported}
        title={supported ? 'Order by voice' : 'Voice ordering needs a browser with speech recognition (try Chrome or Edge)'}
        aria-label="Order by voice"
        className={cn(
          'fixed bottom-24 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.18)] transition-colors',
          supported
            ? 'bg-primary text-primary-foreground active:bg-primary/90'
            : 'cursor-not-allowed bg-secondary text-muted-foreground/40',
        )}
      >
        {supported ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
      </button>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      onClick={phase === 'listening' || phase === 'processing' ? undefined : reset}
    >
      <Card className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        {phase === 'listening' && (
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-primary/15 text-primary">
              <Mic className="h-7 w-7" />
            </div>
            <div>
              <p className="font-semibold">Listening...</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Say what you'd like, e.g. "two margherita pizzas and a coke"
              </p>
            </div>
            <Button variant="outline" className="h-10" onClick={stopListening}>
              Stop
            </Button>
          </CardContent>
        )}

        {phase === 'processing' && (
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              {heardText ? `Heard: "${heardText}" - matching to the menu...` : 'Matching to the menu...'}
            </p>
          </CardContent>
        )}

        {phase === 'error' && (
          <CardContent className="space-y-4 p-6 text-center">
            <p className="text-sm text-muted-foreground">{errorMessage}</p>
            <div className="flex justify-center gap-2">
              <Button variant="outline" onClick={reset}>
                Browse menu instead
              </Button>
              {supported && <Button onClick={startListening}>Try again</Button>}
            </div>
          </CardContent>
        )}

        {phase === 'review' && (
          <>
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-base">Here's what I heard</CardTitle>
                <CardDescription>Review and confirm before adding to your cart.</CardDescription>
              </div>
              <button
                type="button"
                onClick={reset}
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="space-y-3">
              {reviewLines.length === 0 && (
                <p className="text-sm text-muted-foreground">Nothing matched the menu - please browse manually below.</p>
              )}
              <div className="space-y-2">
                {reviewLines.map((line) => (
                  <label
                    key={line.menuItemId}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border p-2.5 transition-colors',
                      line.checked ? 'border-primary bg-primary/5' : 'border-border',
                    )}
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-current text-primary"
                      checked={line.checked}
                      onChange={() => toggleLine(line.menuItemId)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{line.name}</p>
                      <p className="text-xs text-muted-foreground">₹{line.basePrice.toFixed(2)} each</p>
                    </div>
                    <div className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border px-1">
                      <button
                        type="button"
                        className="flex h-6 w-6 items-center justify-center rounded active:bg-secondary"
                        onClick={(e) => {
                          e.preventDefault()
                          adjustQuantity(line.menuItemId, -1)
                        }}
                        aria-label={`Decrease ${line.name} quantity`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center text-sm font-semibold">{line.quantity}</span>
                      <button
                        type="button"
                        className="flex h-6 w-6 items-center justify-center rounded active:bg-secondary"
                        onClick={(e) => {
                          e.preventDefault()
                          adjustQuantity(line.menuItemId, 1)
                        }}
                        aria-label={`Increase ${line.name} quantity`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </label>
                ))}
              </div>

              {unmatched.length > 0 && (
                <div className="rounded-xl bg-secondary/50 p-3 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">Couldn't understand:</p>
                  <ul className="mt-1 list-inside list-disc space-y-0.5">
                    {unmatched.map((phrase, idx) => (
                      <li key={idx}>{phrase}</li>
                    ))}
                  </ul>
                  <p className="mt-1.5">You can add these manually from the menu below.</p>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <Button variant="outline" className="h-11 flex-1 font-semibold" onClick={reset}>
                  Cancel
                </Button>
                <Button
                  className="h-11 flex-[2] gap-1.5 font-semibold"
                  disabled={!reviewLines.some((l) => l.checked)}
                  onClick={handleAddToCart}
                >
                  <Check className="h-4 w-4" />
                  Add to cart
                </Button>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  )
}

export default VoiceOrderButton
