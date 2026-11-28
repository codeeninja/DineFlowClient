import { useEffect, useMemo, useRef } from 'react'

/** Debounces a callback by `delayMs`, always invoking the latest version passed in. */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delayMs: number,
): (...args: Args) => void {
  const callbackRef = useRef(callback)
  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  return useMemo(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined
    return (...args: Args) => {
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(() => callbackRef.current(...args), delayMs)
    }
  }, [delayMs])
}
