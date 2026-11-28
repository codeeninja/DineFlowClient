import { useParams } from 'react-router-dom'
import { QrCode } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

/**
 * Public stub landing page for a scanned table QR code
 * (`/order/:qrToken` - see the table's qrToken, generated server-side in
 * server/src/services/tableService.ts). The actual QR-ordering flow
 * (menu browsing, cart, placing an order against this table's session) is a
 * future build pass; this route only needs to exist so the QR code the
 * Tables module generates points somewhere real.
 */
export default function OrderStubPage() {
  const { qrToken } = useParams<{ qrToken: string }>()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-primary">
        <QrCode className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">QR ordering</h1>
        <p className="text-muted-foreground">Browsing the menu and ordering from your table is coming soon.</p>
      </div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-base">Coming soon</CardTitle>
          <CardDescription>
            This table was identified successfully. The menu-browsing and ordering experience behind this QR code
            is a future build pass.
          </CardDescription>
        </CardHeader>
        <CardContent className="break-all text-xs text-muted-foreground">Table token: {qrToken}</CardContent>
      </Card>
    </div>
  )
}
