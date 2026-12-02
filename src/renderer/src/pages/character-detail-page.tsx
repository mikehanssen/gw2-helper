import { ArrowLeft, Backpack, BookOpen, Hammer, Map as MapIcon, RefreshCw, Shield } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { BuildSection } from '@renderer/components/characters/build-section.tsx'
import { CharacterIdentity } from '@renderer/components/characters/character-identity.tsx'
import { EquipmentSection } from '@renderer/components/characters/equipment-section.tsx'
import { InventorySection } from '@renderer/components/characters/inventory-section.tsx'
import { MapCompletionSection } from '@renderer/components/characters/map-completion-section.tsx'
import { StorySection } from '@renderer/components/characters/story-section.tsx'
import { useCharacterDetail, useMapCompletion } from '@renderer/components/characters/use-characters.ts'
import type { MapCompletionResource } from '@renderer/components/characters/use-characters.ts'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { CHARACTER_SECTIONS, formatPlaytime, formatTimeSpan } from '@shared/characters.ts'
import type { CharacterDetail, CharacterSection } from '@shared/characters.ts'

const SKELETON_HEIGHT = 320

const SECTION_META: Readonly<Record<CharacterSection, { label: string; icon: LucideIcon }>> = {
  equipment: { label: 'Equipment', icon: Shield },
  build: { label: 'Build', icon: Hammer },
  inventory: { label: 'Inventory', icon: Backpack },
  story: { label: 'Story Journal', icon: BookOpen },
  'map-completion': { label: 'Map Completion', icon: MapIcon }
}

interface SectionContentProps {
  section: CharacterSection
  accountId: string
  detail: CharacterDetail
  mapCompletion: MapCompletionResource
}

function SectionContent({ section, accountId, detail, mapCompletion }: Readonly<SectionContentProps>) {
  switch (section) {
    case 'equipment':
      return <EquipmentSection tabs={detail.equipmentTabs} />
    case 'build':
      return <BuildSection tabs={detail.buildTabs} />
    case 'inventory':
      return <InventorySection bags={detail.bags} />
    case 'story':
      return <StorySection accountId={accountId} characterName={detail.summary.name} biography={detail.biography} />
    case 'map-completion':
      return <MapCompletionSection characterName={detail.summary.name} mapCompletion={mapCompletion} />
  }
}

interface DetailViewProps {
  accountId: string
  characterName: string
  section: CharacterSection
}

function CharacterDetailView({ accountId, characterName, section }: Readonly<DetailViewProps>) {
  const { data: detail, isLoading, error, refresh } = useCharacterDetail(accountId, characterName)
  const mapCompletion = useMapCompletion(accountId)
  const { navigate } = useNavigation()
  const now = useNow()
  const summary = detail?.summary
  const createdAt = summary ? new Date(summary.created).getTime() : Number.NaN
  const createdLabel = Number.isNaN(createdAt) ? '' : `Created ${formatTimeSpan(now.getTime() - createdAt)} ago · `

  return (
    <div className="page">
      <button type="button" className="link-button" onClick={() => navigate({ name: 'characters' })}>
        <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
        All characters
      </button>

      <header className="page-header">
        <div className="page-header-text">
          {summary ? (
            <CharacterIdentity character={summary} isHeading />
          ) : (
            <h1 className="page-title">{characterName}</h1>
          )}
          {summary && (
            <p className="muted small">
              {createdLabel}
              Played for {formatPlaytime(summary.playtimeSeconds)} · {summary.deaths.toLocaleString()} deaths ·
              updated {relativeTime(new Date(detail.fetchedAt), now)}
            </p>
          )}
        </div>
        <button type="button" className="btn btn--secondary" onClick={refresh} disabled={isLoading}>
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
          {isLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      {error && (
        <p className="error-text" role="alert">
          Could not load {characterName}: {error}
          {detail ? ' Showing the last loaded results.' : ''}
        </p>
      )}

      <div className="character-detail-layout">
        <nav aria-label="Character sections" className="character-section-nav">
          {CHARACTER_SECTIONS.map((key) => {
            const { label, icon: Icon } = SECTION_META[key]
            const suffix =
              key === 'inventory' && summary ? ` (${summary.inventorySlots.used} / ${summary.inventorySlots.total})` : ''
            return (
              <button
                key={key}
                type="button"
                className="character-section-link"
                aria-current={key === section ? 'page' : undefined}
                onClick={() => navigate({ name: 'characters', characterName, section: key })}
              >
                <Icon size={16} strokeWidth={2} aria-hidden="true" />
                {label}
                {suffix && <span className="faint small">{suffix}</span>}
              </button>
            )
          })}
        </nav>
        <div className="character-detail-main">
          {!detail && isLoading && <Skeleton count={1} height={SKELETON_HEIGHT} />}
          {detail && (
            <SectionContent section={section} accountId={accountId} detail={detail} mapCompletion={mapCompletion} />
          )}
        </div>
      </div>
    </div>
  )
}

export function CharacterDetailPage({
  characterName,
  section
}: Readonly<{ characterName: string; section: CharacterSection }>) {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <CharacterDetailView accountId={activeAccount.id} characterName={characterName} section={section} />
}
