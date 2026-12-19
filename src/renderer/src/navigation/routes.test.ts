import { describe, expect, it } from 'vitest'
import { routeAfterAccountSwitch } from '@renderer/navigation/routes.ts'

describe('routeAfterAccountSwitch', () => {
  it('test_routeAfterAccountSwitch_characterDetail_returnsCharacterList', () => {
    expect(routeAfterAccountSwitch({ name: 'characters', characterName: 'Example Hero', section: 'build' })).toEqual({
      name: 'characters'
    })
  })

  it('test_routeAfterAccountSwitch_otherRoute_keepsRoute', () => {
    const route = { name: 'achievements', categoryId: 12, view: 'almost-done' } as const

    expect(routeAfterAccountSwitch(route)).toBe(route)
  })
})
