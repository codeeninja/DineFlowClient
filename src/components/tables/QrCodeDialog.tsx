import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import type { RestaurantTable } from '@/types/tables'

/**
 * Renders the table's QR code client-side (via the `qrcode` npm package)
 * from its server-generated `qrToken`. The QR encodes a URL of the shape
 * `${origin}/order/:qrToken` - the future QR-ordering module's entry point
 * (currently a "Coming soon" stub route, see OrderStubPage.tsx).
 */
export function QrCodeDialog({
  open,
  onOpenChange,
  table,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  table: RestaurantTable | null
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const orderUrl = table ? `${window.location.origin}/order/${table.qrToken}` : ''

  useEffect(() => {
    if (!open || !table) {
      setDataUrl(null)
      return
    }
    setError(null)
    setDataUrl(null)
    QRCode.toDataURL(orderUrl, { width: 320, margin: 2 })
      .then(setDataUrl)
      .catch(() => setError('Could not generate the QR code. Please try again.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, table])

  function handleDownload() {
    if (!dataUrl || !table) return
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `table-${table.tableNumber}-qr.png`
    link.click()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>QR code - Table {table?.tableNumber}</DialogTitle>
          <DialogDescription>
            Print this and place it on the table. Scanning it opens <code className="text-xs">{orderUrl}</code>.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          {!error && !dataUrl && <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />}
          {dataUrl && (
            <img
              src={dataUrl}
              alt={`QR code for table ${table?.tableNumber}`}
              className="h-64 w-64 rounded-lg border border-border bg-white p-2"
            />
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" onClick={handleDownload} disabled={!dataUrl}>
            <Download className="h-4 w-4" />
            Download PNG
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
