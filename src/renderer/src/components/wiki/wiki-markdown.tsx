import Markdown from 'react-markdown'
import type { Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { toSafeMarkdownUrl } from '@renderer/lib/wiki-markdown.ts'

const REMARK_PLUGINS = [remarkGfm]

const COMPONENTS: Components = {
  img: ({ src, alt }) => <img src={src} alt={alt ?? ''} loading="lazy" />
}

/** Markdown converted from the wiki; raw HTML in it is never rendered. */
export function WikiMarkdown({ markdown, isInline = false }: Readonly<{ markdown: string; isInline?: boolean }>) {
  return (
    <Markdown
      remarkPlugins={REMARK_PLUGINS}
      urlTransform={toSafeMarkdownUrl}
      components={COMPONENTS}
      skipHtml
      disallowedElements={isInline ? ['p'] : undefined}
      unwrapDisallowed={isInline}
    >
      {markdown}
    </Markdown>
  )
}
