import { Boxes } from 'lucide-react'
import { ComingSoon } from '@/pages/dashboard/ComingSoon'

export default function InventoryPage() {
  return (
    <ComingSoon
      Icon={Boxes}
      title="Inventory"
      description="Ingredients, recipes, suppliers and purchase orders."
    />
  )
}
