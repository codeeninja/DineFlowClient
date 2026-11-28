export function minutesSince(fromIso: string, now: number): number {
  return (now - new Date(fromIso).getTime()) / 60_000
}

/** "3:42" for under an hour, "1h 12m" once it crosses an hour - used for KDS prep timers. */
export function formatElapsed(fromIso: string, now: number): string {
  const ms = Math.max(0, now - new Date(fromIso).getTime())
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
