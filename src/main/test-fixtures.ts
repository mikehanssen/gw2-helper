import type { StoredAccount } from '@main/accounts/account-repository.ts'
import type { SecretCipher } from '@main/accounts/secret-cipher.ts'
import { REQUIRED_PERMISSIONS } from '@main/gw2/api-key.ts'
import type { Gw2Account, Gw2Client, TokenInfo } from '@main/gw2/gw2-client.ts'
import type { AchievementDefinition } from '@main/gw2/gw2-schemas.ts'

/** Fake key in the GW2 format — not a real credential. */
export const VALID_API_KEY = '00000000-1111-2222-3333-44444444444444444444-AAAA-BBBB-CCCC-DDDDDDDDDDDD'

export function buildTokenInfo(overrides: Partial<TokenInfo> = {}): TokenInfo {
  return { id: 'token-id', name: 'test-key', permissions: [...REQUIRED_PERMISSIONS], ...overrides }
}

export function buildGw2Account(overrides: Partial<Gw2Account> = {}): Gw2Account {
  return {
    id: 'account-guid-1',
    name: 'Test User.1234',
    world: 1001,
    access: ['GuildWars2'],
    created: '2015-01-01T00:00:00Z',
    ...overrides
  }
}

export function buildStoredAccount(overrides: Partial<StoredAccount> = {}): StoredAccount {
  return {
    ...buildGw2Account(),
    tokenName: 'test-key',
    permissions: [...REQUIRED_PERMISSIONS],
    addedAt: '2026-01-01T00:00:00.000Z',
    lastUsedAt: null,
    encryptedApiKey: 'enc:secret',
    ...overrides
  }
}

/** Reversible fake so tests can assert the key was never stored in plain text. */
export const fakeCipher: SecretCipher = {
  encrypt: (plainText) => `enc:${plainText}`,
  decrypt: (cipherText) => cipherText.replace(/^enc:/, '')
}

export function buildAchievementDefinition(overrides: Partial<AchievementDefinition> = {}): AchievementDefinition {
  return {
    id: 1,
    name: 'Achievement',
    description: '',
    requirement: '',
    locked_text: '',
    flags: [],
    tiers: [{ count: 1, points: 5 }],
    bits: [],
    rewards: [],
    ...overrides
  }
}

export function buildGw2Client(overrides: Partial<Gw2Client> = {}): Gw2Client {
  return {
    getTokenInfo: async () => buildTokenInfo(),
    getAccount: async () => buildGw2Account(),
    getMaterials: async () => [],
    getBank: async () => [],
    getSharedInventory: async () => [],
    getCharacters: async () => [],
    getWallet: async () => [],
    getAccountAchievements: async () => [],
    getAccountAchievementsByIds: async () => [],
    getAchievementCategory: async (categoryId) => ({ id: categoryId, name: 'Category', achievements: [] }),
    getAchievements: async () => [],
    getAchievementCategories: async () => [],
    getAchievementGroups: async () => [],
    getSkins: async () => [],
    getMinis: async () => [],
    getAccountMasteries: async () => [],
    getAccountRecipes: async () => [],
    getLegendaryArmory: async () => [],
    getLegendaryArmoryDefinitions: async () => [],
    getMaterialCategories: async () => [],
    getPrices: async () => [],
    getItems: async () => [],
    getItemSummaries: async () => [],
    getCurrencies: async () => [],
    getWizardsVaultDaily: async () => ({ objectives: [] }),
    getWizardsVaultWeekly: async () => ({ objectives: [] }),
    getWizardsVaultSpecial: async () => ({ objectives: [] }),
    getRaids: async () => [],
    getAccountRaids: async () => [],
    ...overrides
  }
}
