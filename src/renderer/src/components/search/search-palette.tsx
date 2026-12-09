import { useEffect, useRef } from 'react'
import { Search } from 'lucide-react'
import { SearchResults, handleResultsKey } from '@renderer/components/search/search-results.tsx'
import type { SearchState } from '@renderer/components/search/use-search.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'

const RESULTS_ID = 'search-palette-results'

interface SearchPaletteProps {
  isOpen: boolean
  search: SearchState
  onClose: () => void
}

/** ⌘P overlay, centred like VS Code's quick open; shares its query and results with the top-bar search. */
export function SearchPalette({ isOpen, search, onClose }: Readonly<SearchPaletteProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { setIsObscured } = useWiki()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) {
      dialog.showModal()
      inputRef.current?.select()
    }
    if (!isOpen && dialog.open) dialog.close()
    setIsObscured(isOpen)
  }, [isOpen, setIsObscured])

  const hasQuery = search.query.trim() !== ''

  return (
    <dialog
      ref={dialogRef}
      className="search-palette"
      aria-label="Search items, achievements and the wiki"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="search-field search-palette-field">
        <Search size={18} strokeWidth={2} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search your items, achievements and the wiki"
          aria-expanded={hasQuery}
          aria-controls={RESULTS_ID}
          aria-activedescendant={hasQuery ? (search.activeId ?? undefined) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Search items, achievements and the wiki…"
          value={search.query}
          onChange={(event) => search.setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (handleResultsKey(event.key, search)) event.preventDefault()
          }}
        />
        <kbd>esc</kbd>
      </div>
      {hasQuery ? (
        <SearchResults search={search} id={RESULTS_ID} />
      ) : (
        <p className="search-palette-hint faint small">
          Type to search your bank, materials, characters and achievements, plus every page on the Guild Wars 2 wiki. ↑↓ to move, ↵ to
          open.
        </p>
      )}
    </dialog>
  )
}
