import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { SearchPalette } from '@renderer/components/search/search-palette.tsx'
import { SearchResults, handleResultsKey } from '@renderer/components/search/search-results.tsx'
import { useSearch } from '@renderer/components/search/use-search.ts'

const RESULTS_ID = 'item-search-results'

/** Top-bar search over the account's items, achievements and the wiki. ⌘K focuses it in place, ⌘P opens it as a centred overlay. */
export function ItemSearch({ accountId }: Readonly<{ accountId: string }>) {
  const [isOpen, setIsOpen] = useState(false)
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const search = useSearch(accountId, () => {
    setIsOpen(false)
    setIsPaletteOpen(false)
    inputRef.current?.blur()
  })

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey)) return
      const key = event.key.toLowerCase()
      if (key === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      } else if (key === 'p') {
        event.preventDefault()
        setIsOpen(false)
        setIsPaletteOpen(true)
      }
    }
    function closeOnOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    window.addEventListener('keydown', onShortcut)
    window.addEventListener('mousedown', closeOnOutsideClick)
    return () => {
      window.removeEventListener('keydown', onShortcut)
      window.removeEventListener('mousedown', closeOnOutsideClick)
    }
  }, [])

  const isPopoverOpen = isOpen && !isPaletteOpen && search.query.trim() !== ''

  return (
    <div className="item-search" ref={rootRef}>
      <div className="search-field">
        <Search size={16} strokeWidth={2} aria-hidden="true" />
        <label htmlFor="item-search" className="visually-hidden">
          Search your items, achievements and the wiki
        </label>
        <input
          ref={inputRef}
          id="item-search"
          type="search"
          role="combobox"
          aria-expanded={isPopoverOpen}
          aria-controls={RESULTS_ID}
          aria-activedescendant={isPopoverOpen ? (search.activeId ?? undefined) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Search items, achievements and the wiki…"
          value={search.query}
          onChange={(event) => {
            search.setQuery(event.target.value)
            setIsOpen(true)
          }}
          onFocus={() => {
            setIsOpen(true)
            search.inventory.ensureFresh()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false)
              inputRef.current?.blur()
              return
            }
            if (isPopoverOpen && handleResultsKey(event.key, search)) event.preventDefault()
          }}
        />
        <kbd>⌘P</kbd>
      </div>

      {isPopoverOpen && (
        <div className="search-popover">
          <SearchResults search={search} id={RESULTS_ID} />
        </div>
      )}

      <SearchPalette isOpen={isPaletteOpen} search={search} onClose={() => setIsPaletteOpen(false)} />
    </div>
  )
}
