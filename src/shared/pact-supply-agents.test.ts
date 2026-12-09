import { describe, expect, it } from 'vitest'
import { encodeMapChatLink } from '@shared/map-chat-link.ts'
import {
  PACT_AGENTS,
  nextPactAgentMove,
  pactAgentRotationIndex,
  pactAgentsToday
} from '@shared/pact-supply-agents.ts'

describe('pact supply network agents', () => {
  it('test_pactAgentRotationIndex_atAnchor_isZero', () => {
    expect(pactAgentRotationIndex(new Date('2015-10-29T08:00:00.000Z'))).toBe(0)
  })

  it('test_pactAgentRotationIndex_beforeEightUtc_staysOnPreviousDay', () => {
    expect(pactAgentRotationIndex(new Date('2026-12-09T07:59:00.000Z'))).toBe(5)
    expect(pactAgentRotationIndex(new Date('2026-12-09T08:00:00.000Z'))).toBe(6)
  })

  it('test_pactAgentRotationIndex_beforeAnchor_wrapsToValidIndex', () => {
    expect(pactAgentRotationIndex(new Date('2015-10-29T07:00:00.000Z'))).toBe(6)
  })

  it('test_nextPactAgentMove_afterEightUtc_isTomorrow', () => {
    expect(nextPactAgentMove(new Date('2026-12-09T13:00:00.000Z')).toISOString()).toBe('2026-12-10T08:00:00.000Z')
    expect(nextPactAgentMove(new Date('2026-12-09T08:00:00.000Z')).toISOString()).toBe('2026-12-10T08:00:00.000Z')
  })

  it('test_nextPactAgentMove_beforeEightUtc_isToday', () => {
    expect(nextPactAgentMove(new Date('2026-12-09T03:00:00.000Z')).toISOString()).toBe('2026-12-09T08:00:00.000Z')
  })

  it('test_encodeMapChatLink_encodesPoiAsLittleEndianType4', () => {
    expect(encodeMapChatLink(487)).toBe('[&BOcBAAA=]')
  })

  it('test_pactAgentsToday_returnsEachAgentsLocationForTheDay', () => {
    const agents = pactAgentsToday(new Date('2026-12-09T13:00:00.000Z'))

    expect(agents).toHaveLength(PACT_AGENTS.length)
    expect(agents.find((agent) => agent.name === 'Verma Giftrender')?.location.name).toBe('Ferrusatos Village')
    expect(agents.find((agent) => agent.name === 'Lady Derwena')?.chatLink).toBe(encodeMapChatLink(166))
  })

  it('test_pactAgents_everyRotation_hasSevenDays', () => {
    expect(PACT_AGENTS.every((agent) => agent.rotation.length === 7)).toBe(true)
  })
})
