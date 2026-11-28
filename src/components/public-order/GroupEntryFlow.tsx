import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowLeft, Loader2, PartyPopper, Phone, ShieldCheck, User2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useStartCreateGroup,
  useStartJoinGroup,
  useVerifyCreateGroup,
  useVerifyJoinGroup,
} from '@/hooks/usePublicOrder'
import type { ActiveSessionSummary } from '@/types/orders'
import { cn } from '@/lib/utils'

type Mode = 'choice' | 'create-details' | 'create-otp' | 'join-details' | 'join-otp'

interface PendingOtp {
  otpRequestId: string
  resendCooldownSeconds: number
  name: string
  phone: string
  groupCode?: string
}

function errorMessage(err: unknown, fallback: string): string {
  const maybeAxios = err as { response?: { data?: { error?: { message?: string } } } }
  return maybeAxios?.response?.data?.error?.message ?? fallback
}

interface GroupEntryFlowProps {
  qrToken: string
  activeSession: ActiveSessionSummary | null
}

/**
 * The "Invite & Create Group" / "Join a Group Order" OTP-verification flow
 * for a table's QR dine-in ordering (replaces the old single device-token
 * mechanism). Mirrors the reference flow: if the table is free, the guest
 * chooses to start a new group; if it's already occupied, they see a clear
 * "table's occupied" state with a one-tap path to join the existing group
 * instead of a flat rejection.
 */
export default function GroupEntryFlow({ qrToken, activeSession }: GroupEntryFlowProps) {
  const [mode, setMode] = useState<Mode>(activeSession ? 'join-details' : 'choice')
  const [pendingOtp, setPendingOtp] = useState<PendingOtp | null>(null)

  const startCreate = useStartCreateGroup(qrToken)
  const startJoin = useStartJoinGroup(qrToken)
  const verifyCreate = useVerifyCreateGroup(qrToken)
  const verifyJoin = useVerifyJoinGroup(qrToken)

  useEffect(() => {
    // If the table flips from free -> occupied (someone else just started a
    // group) while this guest is still on the landing step, steer them to
    // the join flow instead of letting them submit a doomed "create" request.
    if (activeSession && mode === 'choice') setMode('join-details')
  }, [activeSession, mode])

  function handleCreateSubmit(name: string, phone: string) {
    startCreate.mutate(
      { name, phone },
      {
        onSuccess: (data) => {
          setPendingOtp({ otpRequestId: data.otpRequestId, resendCooldownSeconds: data.resendCooldownSeconds, name, phone })
          setMode('create-otp')
        },
      },
    )
  }

  function handleJoinSubmit(name: string, phone: string, groupCode?: string) {
    startJoin.mutate(
      { name, phone, groupCode },
      {
        onSuccess: (data) => {
          setPendingOtp({ otpRequestId: data.otpRequestId, resendCooldownSeconds: data.resendCooldownSeconds, name, phone, groupCode })
          setMode('join-otp')
        },
      },
    )
  }

  function handleResend() {
    if (!pendingOtp) return
    if (mode === 'create-otp') {
      startCreate.mutate(
        { name: pendingOtp.name, phone: pendingOtp.phone },
        {
          onSuccess: (data) =>
            setPendingOtp((prev) => (prev ? { ...prev, otpRequestId: data.otpRequestId, resendCooldownSeconds: data.resendCooldownSeconds } : prev)),
        },
      )
    } else {
      startJoin.mutate(
        { name: pendingOtp.name, phone: pendingOtp.phone, groupCode: pendingOtp.groupCode },
        {
          onSuccess: (data) =>
            setPendingOtp((prev) => (prev ? { ...prev, otpRequestId: data.otpRequestId, resendCooldownSeconds: data.resendCooldownSeconds } : prev)),
        },
      )
    }
  }

  if (mode === 'choice') {
    return (
      <div className="space-y-4">
        <div className="space-y-1 text-center">
          <h1 className="text-xl font-semibold">Start your order</h1>
          <p className="text-sm text-muted-foreground">Everyone at this table can share one bill.</p>
        </div>
        <Card
          className="cursor-pointer transition-colors hover:border-primary"
          onClick={() => setMode('create-details')}
        >
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <PartyPopper className="h-5 w-5" />
            </div>
            <div>
              <p className="font-medium">Invite &amp; create group</p>
              <p className="text-sm text-muted-foreground">Start a new group order for this table</p>
            </div>
          </CardContent>
        </Card>
        <button
          type="button"
          className="mx-auto block text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          onClick={() => setMode('join-details')}
        >
          Already have a group code? Join a group order
        </button>
      </div>
    )
  }

  if (mode === 'create-details') {
    return (
      <DetailsStep
        kind="create"
        isPending={startCreate.isPending}
        error={startCreate.error ? errorMessage(startCreate.error, 'Something went wrong. Please try again.') : null}
        onBack={() => setMode('choice')}
        onSubmit={handleCreateSubmit}
      />
    )
  }
  if (mode === 'create-otp' && pendingOtp) {
    return (
      <OtpStep
        pendingOtp={pendingOtp}
        isVerifying={verifyCreate.isPending}
        error={verifyCreate.error ? errorMessage(verifyCreate.error, 'Incorrect code. Please try again.') : null}
        onBack={() => setMode('create-details')}
        onResend={handleResend}
        onVerify={(code) => verifyCreate.mutate({ otpRequestId: pendingOtp.otpRequestId, code })}
      />
    )
  }
  if (mode === 'join-details') {
    return (
      <DetailsStep
        kind="join"
        tableOccupied={!!activeSession}
        participantCount={activeSession?.participantCount}
        isPending={startJoin.isPending}
        error={startJoin.error ? errorMessage(startJoin.error, 'Something went wrong. Please try again.') : null}
        onBack={activeSession ? undefined : () => setMode('choice')}
        onSubmit={handleJoinSubmit}
      />
    )
  }
  if (mode === 'join-otp' && pendingOtp) {
    return (
      <OtpStep
        pendingOtp={pendingOtp}
        isVerifying={verifyJoin.isPending}
        error={verifyJoin.error ? errorMessage(verifyJoin.error, 'Incorrect code. Please try again.') : null}
        onBack={() => setMode('join-details')}
        onResend={handleResend}
        onVerify={(code) => verifyJoin.mutate({ otpRequestId: pendingOtp.otpRequestId, code })}
      />
    )
  }
  return null
}

// ---------------------------------------------------------------------------
// Step 1: name + phone
// ---------------------------------------------------------------------------

interface DetailsStepProps {
  kind: 'create' | 'join'
  tableOccupied?: boolean
  participantCount?: number
  isPending: boolean
  error: string | null
  onBack?: () => void
  onSubmit: (name: string, phone: string, groupCode?: string) => void
}

function DetailsStep({ kind, tableOccupied, participantCount, isPending, error, onBack, onSubmit }: DetailsStepProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [groupCode, setGroupCode] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmedName = name.trim()
    const trimmedPhone = phone.trim()
    if (!trimmedName || !trimmedPhone) return
    onSubmit(trimmedName, trimmedPhone, kind === 'join' ? groupCode.trim() || undefined : undefined)
  }

  return (
    <div className="space-y-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      )}

      {kind === 'join' && tableOccupied && (
        <Card className="border-accent/40 bg-accent/5">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-accent" />
              <CardTitle className="text-base">Oops! Table&apos;s occupied</CardTitle>
            </div>
            <CardDescription>
              {typeof participantCount === 'number' && participantCount > 0
                ? `${participantCount} ${participantCount === 1 ? 'person has' : 'people have'} already started an order here.`
                : 'Someone has already started an order here.'}{' '}
              Join their group to add your own items to the shared bill.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <div className="space-y-1">
        <h1 className="text-xl font-semibold">{kind === 'create' ? 'Invite & create group' : 'Join this group'}</h1>
        <p className="text-sm text-muted-foreground">
          {kind === 'create'
            ? "We'll text you a quick verification code to confirm it's really you."
            : "Enter your details and we'll send you a verification code to join."}
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <Label htmlFor="participant-name">Your name</Label>
          <div className="relative">
            <User2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="participant-name"
              className="pl-9"
              placeholder="e.g. Asha"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={150}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="participant-phone">Mobile number</Label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="participant-phone"
              className="pl-9"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              inputMode="tel"
              maxLength={20}
              required
            />
          </div>
        </div>

        {kind === 'join' && !tableOccupied && (
          <div className="space-y-1.5">
            <Label htmlFor="group-code">Group code (optional)</Label>
            <Input
              id="group-code"
              placeholder="e.g. 7F2KQD"
              value={groupCode}
              onChange={(e) => setGroupCode(e.target.value.toUpperCase())}
              maxLength={6}
              className="font-mono uppercase tracking-widest"
            />
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" className="w-full" size="lg" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          Send verification code
        </Button>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Step 2: OTP entry with countdown + resend
// ---------------------------------------------------------------------------

interface OtpStepProps {
  pendingOtp: PendingOtp
  isVerifying: boolean
  error: string | null
  onBack: () => void
  onResend: () => void
  onVerify: (code: string) => void
}

function useCountdown(resetKey: string, seconds: number) {
  const [remaining, setRemaining] = useState(seconds)
  useEffect(() => {
    setRemaining(seconds)
    const interval = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000)
    return () => clearInterval(interval)
    // Restart the countdown whenever a NEW otp request id arrives (resend).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey])
  return remaining
}

function OtpStep({ pendingOtp, isVerifying, error, onBack, onResend, onVerify }: OtpStepProps) {
  const [code, setCode] = useState('')
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])
  const remaining = useCountdown(pendingOtp.otpRequestId, pendingOtp.resendCooldownSeconds)
  const canResend = remaining <= 0

  useEffect(() => {
    setCode('')
    inputsRef.current[0]?.focus()
  }, [pendingOtp.otpRequestId])

  function handleDigitChange(index: number, value: string) {
    const digits = value.replace(/\D/g, '')
    const next = code.split('')
    if (!digits) {
      next[index] = ''
      setCode(next.join(''))
      return
    }
    next[index] = digits[digits.length - 1]
    setCode(next.join('').slice(0, 6))
    if (index < 5) inputsRef.current[index + 1]?.focus()
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="space-y-1 text-center">
        <h1 className="text-xl font-semibold">Enter verification code</h1>
        <p className="text-sm text-muted-foreground">
          We sent a 6-digit code to <span className="font-medium text-foreground">{pendingOtp.phone}</span>
        </p>
      </div>

      <div className="flex justify-center gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <input
            key={i}
            ref={(el) => (inputsRef.current[i] = el)}
            value={code[i] ?? ''}
            onChange={(e) => handleDigitChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            inputMode="numeric"
            maxLength={1}
            className={cn(
              'h-12 w-10 rounded-md border border-input bg-background text-center text-lg font-semibold shadow-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            )}
          />
        ))}
      </div>

      {error && <p className="text-center text-sm text-destructive">{error}</p>}

      <Button className="w-full" size="lg" disabled={code.length !== 6 || isVerifying} onClick={() => onVerify(code)}>
        {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
        Verify &amp; continue
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {canResend ? (
          <button type="button" className="font-medium text-primary underline-offset-4 hover:underline" onClick={onResend}>
            Didn&apos;t get it? Resend code
          </button>
        ) : (
          <>Resend code in {remaining}s</>
        )}
      </p>
    </div>
  )
}
