import { useEffect } from 'react'
import { authApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

/**
 * On first load the browser has no access token in memory (it is never
 * persisted to storage), only the HttpOnly refresh cookie if the user was
 * previously logged in. This silently exchanges that cookie for a fresh
 * access token once, so a page reload doesn't force a re-login.
 */
export function useAuthBootstrap() {
  const bootstrapped = useAuthStore((s) => s.bootstrapped)
  const setBootstrapped = useAuthStore((s) => s.setBootstrapped)
  const setSession = useAuthStore((s) => s.setSession)
  const clearSession = useAuthStore((s) => s.clearSession)

  useEffect(() => {
    if (bootstrapped) return
    let cancelled = false

    authApi
      .refresh()
      .then(async (res) => {
        if (cancelled) return
        setSession({ accessToken: res.data.accessToken, user: res.data.user })
        const me = await authApi.me()
        if (cancelled) return
        setSession({ accessToken: res.data.accessToken, user: me.data.user, memberships: me.data.memberships })
      })
      .catch(() => {
        if (!cancelled) clearSession()
      })
      .finally(() => {
        if (!cancelled) setBootstrapped(true)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return bootstrapped
}
