export interface UsefulLink {
  id: string
  name: string
  url: string
  description: string
}

export interface UsefulLinkGroup {
  id: string
  label: string
  links: readonly UsefulLink[]
}

/** Community sites shown on the Useful links page. Their origins are also the only extra sites the app may open. */
export const USEFUL_LINK_GROUPS: readonly UsefulLinkGroup[] = [
  {
    id: 'tools',
    label: 'Tools',
    links: [
      {
        id: 'gw2efficiency',
        name: 'gw2efficiency',
        url: 'https://gw2efficiency.com',
        description: 'Account value, crafting calculator, legendary planner and Trading Post tools.'
      },
      {
        id: 'metaforge-inventory-cleanup',
        name: 'MetaForge inventory cleanup',
        url: 'https://metaforge.app/guild-wars-2/inventory-cleanup',
        description: 'What to do with every item clogging your bags and bank.'
      },
      {
        id: 'blish-hud',
        name: 'Blish HUD',
        url: 'https://blishhud.com',
        description: 'In-game overlay with modules for timers, markers, pathing and more.'
      },
      {
        id: 'fast-farming-community',
        name: 'Fast Farming Community',
        url: 'https://fast.farming-community.eu/',
        description: 'Farming guides, gold-per-hour comparisons and material conversions.'
      }
    ]
  },
  {
    id: 'builds',
    label: 'Builds and guides',
    links: [
      {
        id: 'snow-crows',
        name: 'Snow Crows',
        url: 'https://snowcrows.com',
        description: 'Benchmarked raid, strike and fractal builds with rotation guides.'
      },
      {
        id: 'hardstuck',
        name: 'Hardstuck',
        url: 'https://hardstuck.gg/',
        description: 'Builds and guides for PvE, WvW and PvP.'
      },
      {
        id: 'metabattle',
        name: 'MetaBattle',
        url: 'https://metabattle.com/wiki/MetaBattle_Wiki',
        description: 'Community build wiki covering every game mode.'
      }
    ]
  }
]

/** Distinct origins of every useful link, for the main process's external-link allowlist. */
export function usefulLinkOrigins(groups: readonly UsefulLinkGroup[] = USEFUL_LINK_GROUPS): string[] {
  return [...new Set(groups.flatMap((group) => group.links.map((link) => new URL(link.url).origin)))]
}

/** Host name without `www.`, shown under each link so users can see where it goes. */
export function displayHost(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '')
}
