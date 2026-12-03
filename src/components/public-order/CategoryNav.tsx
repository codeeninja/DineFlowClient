import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

interface CategoryNavItem {
  id: string
  name: string
}

interface CategoryNavProps {
  categories: CategoryNavItem[]
  activeId: string | undefined
  onSelect: (id: string) => void
}

/**
 * Horizontal, scrollable pill tab bar sitting just under the sticky header,
 * itself stuck to the page while scrolling. Keeps the active pill in view
 * (scrolled into the visible window) whenever the active category changes,
 * e.g. as the user scrolls through the menu (see the IntersectionObserver
 * scroll-spy in OrderStubPage).
 */
export function CategoryNav({ categories, activeId, onSelect }: CategoryNavProps) {
  const railRef = useRef<HTMLDivElement>(null)
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  useEffect(() => {
    if (!activeId) return
    const pill = pillRefs.current[activeId]
    pill?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [activeId])

  if (categories.length === 0) return null

  return (
    <div
      ref={railRef}
      className="flex gap-2 overflow-x-auto px-4 py-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {categories.map((category) => {
        const isActive = category.id === activeId
        return (
          <button
            key={category.id}
            ref={(el) => (pillRefs.current[category.id] = el)}
            type="button"
            onClick={() => onSelect(category.id)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium capitalize transition-colors',
              isActive
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'border-border bg-secondary/60 text-muted-foreground hover:bg-secondary',
            )}
          >
            {category.name}
          </button>
        )
      })}
    </div>
  )
}

export default CategoryNav
