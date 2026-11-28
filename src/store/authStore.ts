import { create } from 'zustand'
import type { Membership, SafeUser } from '@/types/auth'

interface AuthState {
  accessToken: string | null
  user: SafeUser | null
  memberships: Membership[]
  /** Whether the initial silent-refresh bootstrap has finished. */
  bootstrapped: boolean
  setSession: (payload: { accessToken: string; user: SafeUser; memberships?: Membership[] }) => void
  setMemberships: (memberships: Membership[]) => void
  clearSession: () => void
  setBootstrapped: (value: boolean) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  memberships: [],
  bootstrapped: false,
  setSession: ({ accessToken, user, memberships }) =>
    set((state) => ({
      accessToken,
      user,
      memberships: memberships ?? state.memberships,
    })),
  setMemberships: (memberships) => set({ memberships }),
  clearSession: () => set({ accessToken: null, user: null, memberships: [] }),
  setBootstrapped: (value) => set({ bootstrapped: value }),
}))

/** The restaurant the dashboard currently operates on (first membership for this slice). */
export function useCurrentRestaurant() {
  return useAuthStore((state) => state.memberships[0]?.restaurant)
}

export function useCurrentRole() {
  return useAuthStore((state) => state.memberships[0]?.role)
}
