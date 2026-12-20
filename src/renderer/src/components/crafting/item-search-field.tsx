import { useEffect, useId, useState } from 'react'
import { ItemIcon } from '@renderer/components/wallet/item-icon.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { ItemRef } from '@shared/characters.ts'

const SEARCH_DEBOUNCE_MS = 250
const MIN_QUERY_LENGTH = 2

interface ItemSearchFieldProps {
  label: string
  /** Shown while the field is not being edited, e.g. the current item's name. */
  placeholder: string
  onPick: (item: ItemRef) => void
}

/** A text field that lists craftable items as you type; Enter or a click picks one. */
export function ItemSearchField({ label, placeholder, onPick }: Readonly<ItemSearchFieldProps>) {
  const listId = useId()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ItemRef[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [status, setStatus] = useState<string | null>(null)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) return
    let isCurrent = true
    const timer = setTimeout(() => {
      setStatus('Searching… the first search builds the recipe index and can take a minute.')
      window.gwHelper.crafting
        .searchItems(trimmed)
        .then((found) => {
          if (!isCurrent) return
          const items = unwrap(found)
          setResults(items)
          setActiveIndex(0)
          setStatus(items.length === 0 ? `No craftable item matches “${trimmed}”.` : null)
        })
        .catch((caught: unknown) => {
          if (isCurrent) setStatus(toErrorMessage(caught))
        })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [query])

  const isOpen = query.trim().length >= MIN_QUERY_LENGTH
  const pick = (item: ItemRef) => {
    onPick(item)
    setQuery('')
    setResults([])
    setStatus(null)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') setActiveIndex((index) => Math.min(index + 1, results.length - 1))
    else if (event.key === 'ArrowUp') setActiveIndex((index) => Math.max(index - 1, 0))
    else if (event.key === 'Escape') setQuery('')
    else if (event.key === 'Enter' && results[activeIndex]) pick(results[activeIndex])
    else return
    event.preventDefault()
  }

  return (
    <div className="crafting-search">
      <input
        type="search"
        className="field-input"
        aria-label={label}
        role="combobox"
        aria-expanded={isOpen && results.length > 0}
        aria-controls={listId}
        aria-activedescendant={results[activeIndex] ? `${listId}-${results[activeIndex].itemId}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {isOpen && (results.length > 0 || status) && (
        <div className="crafting-search-popover">
          {status && <p className="faint small crafting-search-status">{status}</p>}
          <ul id={listId} role="listbox" aria-label={`${label} results`}>
            {results.map((item, index) => (
              <li
                key={item.itemId}
                id={`${listId}-${item.itemId}`}
                role="option"
                aria-selected={index === activeIndex}
                data-rarity={item.rarity ? item.rarity.toLowerCase() : undefined}
                onMouseDown={(event) => {
                  event.preventDefault()
                  pick(item)
                }}
                onMouseEnter={() => setActiveIndex(index)}
              >
                <ItemIcon icon={item.icon} />
                <span className="crafting-item-name">{item.name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
