import { displayProfession } from '@shared/characters.ts'
import type { CharacterSummary } from '@shared/characters.ts'

const ICON_SIZE = 32

/** Profession icon, name and "Lvl 80 Sylvari Ritualist [TAG]", shared by the overview card and the detail header. */
export function CharacterIdentity({
  character,
  isHeading = false
}: Readonly<{ character: CharacterSummary; isHeading?: boolean }>) {
  const icon = character.eliteSpecialization?.icon ?? character.professionIcon
  const NameTag = isHeading ? 'h1' : 'span'
  return (
    <span className={isHeading ? 'character-identity character-identity--heading' : 'character-identity'}>
      {icon ? (
        <img src={icon} alt="" width={ICON_SIZE} height={ICON_SIZE} className="character-identity-icon" />
      ) : (
        <span className="character-identity-icon" aria-hidden="true" />
      )}
      <span className="character-identity-text">
        <NameTag className="character-identity-name">{character.name}</NameTag>
        <span className="character-identity-meta">
          Lvl {character.level} {character.race} {displayProfession(character)}
          {character.guild && (
            <span className="character-identity-guild" title={character.guild.name}>
              [{character.guild.tag}]
            </span>
          )}
        </span>
      </span>
    </span>
  )
}
