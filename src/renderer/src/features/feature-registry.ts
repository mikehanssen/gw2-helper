import type { ComponentType } from 'react'
import { AccountsPage } from '@renderer/pages/accounts-page.tsx'
import { OverviewPage } from '@renderer/pages/overview-page.tsx'

export interface Feature {
  id: string
  label: string
  icon: string
  component: ComponentType
}

/**
 * Sidebar menu entries. To add a feature, create a page component and register it here —
 * the sidebar and router pick it up automatically.
 */
export const FEATURES: readonly Feature[] = [
  { id: 'overview', label: 'Overview', icon: '◈', component: OverviewPage },
  { id: 'accounts', label: 'Accounts', icon: '⚇', component: AccountsPage }
]

export const DEFAULT_FEATURE_ID = 'overview'
