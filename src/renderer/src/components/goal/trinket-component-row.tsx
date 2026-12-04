import type { ComponentStatus } from '@shared/legendary/derived/trinket-components.ts'

export function TrinketComponentRow({ components }: Readonly<{ components: readonly ComponentStatus[] }>) {
  return (
    <section className="piece-grid trinket-components" aria-label="Recipe components">
      {components.map(({ component, isOwned }) => (
        <div key={component.id} className={`piece-card piece-card--${isOwned ? 'ready' : 'gifts'}`}>
          <div className="piece-card-head">
            <span className="piece-card-name">{component.label}</span>
            <span className={isOwned ? 'badge badge--accent' : 'badge'}>{isOwned ? 'Owned' : 'Missing'}</span>
          </div>
        </div>
      ))}
    </section>
  )
}
