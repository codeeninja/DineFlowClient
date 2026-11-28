import { Settings } from 'lucide-react'
import { ComingSoon } from '@/pages/dashboard/ComingSoon'

export default function SettingsPage() {
  return (
    <ComingSoon
      Icon={Settings}
      title="Settings"
      description="Restaurant profile, branches, taxes, service charges and payment methods."
    />
  )
}
