import { io, type Socket } from 'socket.io-client'

// One Socket.IO connection per "mode" (authenticated staff vs anonymous
// customer), reused across hook mounts within the same browser tab. See
// server/src/realtime/socket.ts for the server-side auth/room contract this
// mirrors.

let staffSocket: Socket | null = null
let staffSocketKey: string | null = null

/**
 * Staff connection: authenticated with the current access token, scoped to
 * one restaurant's room. The server re-verifies `restaurantId` against a
 * real RestaurantUser membership row before joining the room - this is only
 * ever used as a lookup key, never trusted for authorization by itself.
 */
export function getStaffSocket(restaurantId: string, accessToken: string): Socket {
  const key = `${restaurantId}:${accessToken}`
  if (staffSocket && staffSocketKey === key) {
    return staffSocket
  }
  if (staffSocket) {
    staffSocket.disconnect()
  }
  staffSocketKey = key
  staffSocket = io(import.meta.env.VITE_SOCKET_URL || '/', {
    path: '/socket.io',
    auth: { token: accessToken, restaurantId },
    transports: ['websocket', 'polling'],
  })
  return staffSocket
}

export function disconnectStaffSocket(): void {
  staffSocket?.disconnect()
  staffSocket = null
  staffSocketKey = null
}

let publicSocket: Socket | null = null

/** Anonymous connection used only by the customer-facing order-status view. */
export function getPublicSocket(): Socket {
  if (!publicSocket) {
    publicSocket = io(import.meta.env.VITE_SOCKET_URL || '/', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    })
  }
  return publicSocket
}
