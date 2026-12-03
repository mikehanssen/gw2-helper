import { WikiMarkdown } from '@renderer/components/wiki/wiki-markdown.tsx'
import type { WikiInfobox as WikiInfoboxData } from '@renderer/lib/wiki-markdown.ts'

/** The wiki's infobox (item type, collection, rarity, …), shown beside the article text. */
export function WikiInfobox({ infobox }: Readonly<{ infobox: WikiInfoboxData }>) {
  return (
    <aside className="wiki-infobox" aria-label={infobox.title || 'Details'}>
      <div className="wiki-infobox-header">
        <span className="wiki-infobox-title">{infobox.title}</span>
        {infobox.iconUrl && <img src={infobox.iconUrl} alt="" width={40} height={40} loading="lazy" />}
      </div>
      {infobox.rows.length > 0 && (
        <dl className="wiki-infobox-rows">
          {infobox.rows.map((row, index) => (
            <div key={`${row.label}-${index}`} className="wiki-infobox-row">
              <dt>{row.label}</dt>
              <dd data-rarity={row.rarity ?? undefined}>
                <WikiMarkdown markdown={row.value} isInline />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </aside>
  )
}
