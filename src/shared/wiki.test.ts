import { describe, expect, it } from 'vitest'
import {
  classifyWikiPanelLink,
  isWikiUrl,
  toWikiPagePath,
  toWikiSearchPath,
  toWikiUrl,
  wikiBoundsSchema,
  wikiSearchQuerySchema,
  wikiUrlSchema
} from '@shared/wiki.ts'

describe('isWikiUrl', () => {
  it('test_isWikiUrl_wikiPage_isAllowed', () => {
    expect(isWikiUrl('https://wiki.guildwars2.com/wiki/Gift_of_Expertise')).toBe(true)
  })

  it('test_isWikiUrl_lookalikesAndOtherSchemes_areRejected', () => {
    expect(isWikiUrl('http://wiki.guildwars2.com/wiki/A')).toBe(false)
    expect(isWikiUrl('https://wiki.guildwars2.com.evil.example/wiki/A')).toBe(false)
    expect(isWikiUrl('https://evil.example/?u=https://wiki.guildwars2.com')).toBe(false)
    expect(isWikiUrl('https://user:pass@wiki.guildwars2.com/wiki/A')).toBe(false)
    expect(isWikiUrl('javascript:alert(1)')).toBe(false)
    expect(isWikiUrl('not a url')).toBe(false)
  })
})

describe('classifyWikiPanelLink', () => {
  it('test_classify_routesWikiHttpsAndOthers', () => {
    expect(classifyWikiPanelLink('https://wiki.guildwars2.com/wiki/Lyhr')).toBe('wiki-panel')
    expect(classifyWikiPanelLink('https://www.reddit.com/r/Guildwars2')).toBe('system-browser')
    expect(classifyWikiPanelLink('file:///etc/passwd')).toBe('blocked')
    expect(classifyWikiPanelLink('http://example.com')).toBe('blocked')
  })
})

describe('schemas', () => {
  it('test_wikiUrlSchema_rejectsNonWiki', () => {
    expect(wikiUrlSchema.safeParse(toWikiUrl('Obsidian_armor')).success).toBe(true)
    expect(wikiUrlSchema.safeParse('https://example.com').success).toBe(false)
  })

  it('test_wikiBoundsSchema_rejectsNegativeAndFractional', () => {
    expect(wikiBoundsSchema.safeParse({ x: 0, y: 0, width: 400, height: 800 }).success).toBe(true)
    expect(wikiBoundsSchema.safeParse({ x: -1, y: 0, width: 400, height: 800 }).success).toBe(false)
    expect(wikiBoundsSchema.safeParse({ x: 0.5, y: 0, width: 400, height: 800 }).success).toBe(false)
  })
})

describe('toWikiSearchPath', () => {
  it('test_toWikiSearchPath_spacesBecomeUnderscores', () => {
    expect(toWikiSearchPath(' Here and Now ')).toBe('Special:Search/Here_and_Now')
  })

  it('test_toWikiSearchPath_specialCharacters_areEncodedAndStayOnWiki', () => {
    const path = toWikiSearchPath('What? #1/2')

    expect(path).toBe('Special:Search/What%3F_%231%2F2')
    expect(isWikiUrl(toWikiUrl(path))).toBe(true)
  })
})

describe('toWikiPagePath', () => {
  it('test_toWikiPagePath_keepsNamespaceAndSubpageReadable', () => {
    expect(toWikiPagePath('Recipe: Legendary Obsidian Armor/Archived')).toBe('Recipe:_Legendary_Obsidian_Armor/Archived')
  })

  it('test_toWikiPagePath_queryCharacters_areEncoded', () => {
    expect(toWikiPagePath("Who's #1? A&B")).toBe("Who's_%231%3F_A%26B")
  })
})

describe('wikiSearchQuerySchema', () => {
  it('test_wikiSearchQuerySchema_trimsAndBoundsLength', () => {
    expect(wikiSearchQuerySchema.parse('  mystic coin ')).toBe('mystic coin')
    expect(wikiSearchQuerySchema.safeParse(' a ').success).toBe(false)
    expect(wikiSearchQuerySchema.safeParse('x'.repeat(101)).success).toBe(false)
  })
})
