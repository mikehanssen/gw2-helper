import type { ReactNode } from 'react'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { toWikiUrl } from '@shared/wiki.ts'

interface WikiLinkProps {
  /** Wiki page path, e.g. "Gift_of_Expertise". */
  path: string
  className?: string
  ariaLabel?: string
  children: ReactNode
}

/** A real link (copyable, focusable) that opens the page in the in-app wiki panel. */
export function WikiLink({ path, className, ariaLabel, children }: Readonly<WikiLinkProps>) {
  const { open } = useWiki()
  const url = toWikiUrl(path)
  return (
    <a
      href={url}
      className={className}
      aria-label={ariaLabel}
      onClick={(event) => {
        event.preventDefault()
        open(url)
      }}
    >
      {children}
    </a>
  )
}
