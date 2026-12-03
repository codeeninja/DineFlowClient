import { useState } from 'react'
import { Check, ChevronDown, Copy, Crown, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useParticipantRoster } from '@/hooks/usePublicOrder'
import { cn } from '@/lib/utils'

interface GroupRosterBarProps {
  qrToken: string
  participantToken: string
  groupCode: string
  myParticipantId: string
}

/**
 * "X people at this table" live indicator - expands to show everyone's NAME
 * (never phone numbers, per spec) and who's the group owner. Refetches
 * automatically whenever `session:participantJoined` fires (see
 * useTableSessionLive in usePublicOrder.ts, wired up by the parent page).
 */
export default function GroupRosterBar({ qrToken, participantToken, groupCode, myParticipantId }: GroupRosterBarProps) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const roster = useParticipantRoster(qrToken, participantToken)
  const participants = roster.data?.participants ?? []

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(groupCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard API unavailable - silently ignore, the code is still on screen
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="flex min-h-[3rem] w-full items-center justify-between gap-2 px-3.5 py-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Users className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold">
            {participants.length || 1} {participants.length === 1 ? 'person' : 'people'} at this table
          </span>
        </div>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', expanded && 'rotate-180')} />
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-border/60 bg-secondary/30 px-3.5 pb-3.5 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {participants.map((p) => (
              <Badge key={p.id} variant={p.id === myParticipantId ? 'default' : 'outline'} className="gap-1 py-1">
                {p.isGroupOwner && <Crown className="h-3 w-3" />}
                {p.name}
                {p.id === myParticipantId && ' (you)'}
              </Badge>
            ))}
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="flex min-h-[2rem] items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
            Group code: <span className="font-mono font-semibold tracking-widest text-foreground">{groupCode}</span>
          </button>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Anyone else at this table can order too - just have them scan the same QR code on their own phone.
          </p>
        </div>
      )}
    </div>
  )
}
