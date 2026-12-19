import { describe, expect, it } from 'vitest'
import { USEFUL_LINK_GROUPS, displayHost, usefulLinkOrigins } from '@shared/useful-links.ts'

const ALL_LINKS = USEFUL_LINK_GROUPS.flatMap((group) => group.links)

describe('USEFUL_LINK_GROUPS', () => {
  it('test_usefulLinks_everyLink_isHttps', () => {
    for (const link of ALL_LINKS) expect(new URL(link.url).protocol).toBe('https:')
  })

  it('test_usefulLinks_ids_areUnique', () => {
    const ids = ALL_LINKS.map((link) => link.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('usefulLinkOrigins', () => {
  it('test_usefulLinkOrigins_linksWithPaths_returnsDistinctOrigins', () => {
    const origins = usefulLinkOrigins([
      {
        id: 'group',
        label: 'Group',
        links: [
          { id: 'a', name: 'A', url: 'https://example.com/one', description: '' },
          { id: 'b', name: 'B', url: 'https://example.com/two/', description: '' },
          { id: 'c', name: 'C', url: 'https://sub.example.org/', description: '' }
        ]
      }
    ])

    expect(origins).toEqual(['https://example.com', 'https://sub.example.org'])
  })

  it('test_usefulLinkOrigins_defaultGroups_hasOneOriginPerSite', () => {
    expect(usefulLinkOrigins()).toHaveLength(ALL_LINKS.length)
  })
})

describe('displayHost', () => {
  it('test_displayHost_wwwAndPath_returnsBareHost', () => {
    expect(displayHost('https://www.example.com/wiki/Page')).toBe('example.com')
  })
})
