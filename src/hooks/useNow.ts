import { useEffect, useState } from 'react'

/** Ticks every `intervalMs` - used to drive client-side elapsed-time timers (KDS prep timers). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
