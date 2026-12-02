import { useState } from 'react'
import type { CSSProperties } from 'react'
import { CopyButton } from '@renderer/components/ui/copy-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import type { BuildSpecialization, BuildTab, NamedIconRef, TraitRef } from '@shared/characters.ts'

const SKILL_ICON_SIZE = 48
const TRAIT_ICON_SIZE = 32
const SPEC_ICON_SIZE = 56
const TRAITS_PER_TIER = 3
const RENDER_SERVICE_PREFIX = 'https://render.guildwars2.com/'

/** Only plain render-service URLs go into a CSS `url()`, so API data can never break out of the declaration. */
function backgroundStyle(url: string | null): CSSProperties | undefined {
  if (!url || !url.startsWith(RENDER_SERVICE_PREFIX) || /["'()\\\s]/.test(url)) return undefined
  return { backgroundImage: `url("${url}")` }
}

function SkillIcon({ skill, label }: Readonly<{ skill: NamedIconRef | null; label: string }>) {
  if (!skill) return <span className="build-skill build-skill--empty" aria-label={`${label}: empty`} />
  return skill.icon ? (
    <img
      src={skill.icon}
      alt={`${label}: ${skill.name}`}
      title={skill.name}
      width={SKILL_ICON_SIZE}
      height={SKILL_ICON_SIZE}
      className="build-skill"
    />
  ) : (
    <span className="build-skill" title={skill.name} aria-label={`${label}: ${skill.name}`} />
  )
}

function TraitIcon({ trait, isSelected }: Readonly<{ trait: TraitRef; isSelected: boolean }>) {
  const className = isSelected ? 'build-trait build-trait--selected' : 'build-trait'
  const title = trait.description ? `${trait.name}\n${trait.description}` : trait.name
  return trait.icon ? (
    <img
      src={trait.icon}
      alt={isSelected ? `${trait.name} (selected)` : trait.name}
      title={title}
      width={TRAIT_ICON_SIZE}
      height={TRAIT_ICON_SIZE}
      className={className}
    />
  ) : (
    <span className={className} title={title} />
  )
}

function SpecializationRow({ specialization }: Readonly<{ specialization: BuildSpecialization }>) {
  const tiers = Array.from({ length: TRAITS_PER_TIER }, (_, tier) =>
    specialization.majorTraits.slice(tier * TRAITS_PER_TIER, (tier + 1) * TRAITS_PER_TIER)
  )
  return (
    <li
      className="build-spec"
      style={backgroundStyle(specialization.background)}
    >
      <div className="build-spec-name">
        {specialization.icon && (
          <img src={specialization.icon} alt="" width={SPEC_ICON_SIZE} height={SPEC_ICON_SIZE} />
        )}
        <span>{specialization.name}</span>
      </div>
      <div className="build-spec-traits">
        {tiers.map((tierTraits, tier) => (
          <div key={tier} className="build-spec-tier">
            {specialization.minorTraits[tier] && (
              <TraitIcon trait={specialization.minorTraits[tier]} isSelected />
            )}
            <div className="build-spec-majors">
              {tierTraits.map((trait) => (
                <TraitIcon
                  key={trait.id}
                  trait={trait}
                  isSelected={specialization.selectedTraitIds.includes(trait.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </li>
  )
}

function ChatLink({ code }: Readonly<{ code: string }>) {
  return (
    <div className="build-chat-link">
      <code>{code}</code>
      <CopyButton text={code} />
    </div>
  )
}

export function BuildSection({ tabs }: Readonly<{ tabs: readonly BuildTab[] }>) {
  const [selectedTab, setSelectedTab] = useState(() => String((tabs.find((tab) => tab.isActive) ?? tabs[0])?.tab ?? ''))
  const tab = tabs.find((entry) => String(entry.tab) === selectedTab) ?? tabs[0]
  if (!tab) {
    return <p className="muted">No builds available. Builds need an API key with the “builds” permission.</p>
  }

  return (
    <div className="character-section">
      {tabs.length > 1 && (
        <SegmentedControl
          label="Build template"
          size="small"
          value={String(tab.tab)}
          onChange={setSelectedTab}
          options={tabs.map((entry) => ({
            value: String(entry.tab),
            label: `${entry.name || `Tab ${entry.tab}`}${entry.isActive ? ' (active)' : ''}`
          }))}
        />
      )}

      <section aria-labelledby="build-template" className="build-block">
        <h3 id="build-template" className="section-label">
          Build template
        </h3>
        {tab.chatLink ? <ChatLink code={tab.chatLink} /> : <p className="muted small">No chat code for this profession.</p>}
      </section>

      <section aria-labelledby="build-skills" className="build-block">
        <h3 id="build-skills" className="section-label">
          Skills
        </h3>
        <div className="build-skills">
          <SkillIcon skill={tab.skills.heal} label="Heal" />
          {tab.skills.utilities.map((skill, index) => (
            <SkillIcon key={index} skill={skill} label={`Utility ${index + 1}`} />
          ))}
          <SkillIcon skill={tab.skills.elite} label="Elite" />
        </div>
      </section>

      <section aria-labelledby="build-traits" className="build-block">
        <h3 id="build-traits" className="section-label">
          Traits
        </h3>
        <ul className="build-specs">
          {tab.specializations.map((specialization) => (
            <SpecializationRow key={specialization.id} specialization={specialization} />
          ))}
        </ul>
      </section>
    </div>
  )
}
