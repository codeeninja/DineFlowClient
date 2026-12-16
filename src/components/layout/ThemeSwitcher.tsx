import { Palette } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { THEME_OPTIONS, useThemeStore } from '@/store/themeStore'

function ThemeSwatch({ background, primary }: { background: string; primary: string }) {
  return (
    <span
      className="inline-flex h-4 w-4 shrink-0 overflow-hidden rounded-full border border-border/60"
      style={{ background }}
      aria-hidden
    >
      <span className="h-full w-1/2" style={{ background: primary }} />
    </span>
  )
}

/** Staff-dashboard-only theme switcher - see src/store/themeStore.ts and the
 * `html[data-theme="..."]` blocks in src/index.css for how a theme choice
 * here re-skins the whole app via CSS variables, no other code involved. */
export function ThemeSwitcher() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)

  const lightThemes = THEME_OPTIONS.filter((t) => t.group === 'light')
  const darkThemes = THEME_OPTIONS.filter((t) => t.group === 'dark')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme">
          <Palette className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuLabel className="text-xs text-muted-foreground">Light</DropdownMenuLabel>
          {lightThemes.map((t) => (
            <DropdownMenuRadioItem key={t.id} value={t.id} className="gap-2">
              <ThemeSwatch background={t.swatchBackground} primary={t.swatchPrimary} />
              {t.label}
            </DropdownMenuRadioItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">Dark</DropdownMenuLabel>
          {darkThemes.map((t) => (
            <DropdownMenuRadioItem key={t.id} value={t.id} className="gap-2">
              <ThemeSwatch background={t.swatchBackground} primary={t.swatchPrimary} />
              {t.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
