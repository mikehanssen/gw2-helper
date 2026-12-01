import { describe, expect, it } from 'vitest'
import { DEFAULT_DASHBOARD_PREFERENCES, DASHBOARD_WIDGET_IDS, isWidgetVisible, withWidgetVisibility } from '@shared/dashboard.ts'

describe('dashboard preferences', () => {
  it('test_isWidgetVisible_defaults_showsEveryWidget', () => {
    expect(DASHBOARD_WIDGET_IDS.every((id) => isWidgetVisible(DEFAULT_DASHBOARD_PREFERENCES, id))).toBe(true)
  })

  it('test_withWidgetVisibility_hide_onlyHidesThatWidget', () => {
    const next = withWidgetVisibility(DEFAULT_DASHBOARD_PREFERENCES, 'wv-daily', false)

    expect(isWidgetVisible(next, 'wv-daily')).toBe(false)
    expect(isWidgetVisible(next, 'wv-weekly')).toBe(true)
  })

  it('test_withWidgetVisibility_hideTwice_storesOnce', () => {
    const once = withWidgetVisibility(DEFAULT_DASHBOARD_PREFERENCES, 'wv-daily', false)

    expect(withWidgetVisibility(once, 'wv-daily', false).hiddenWidgets).toEqual(['wv-daily'])
  })

  it('test_withWidgetVisibility_show_removesFromHidden', () => {
    const preferences = withWidgetVisibility(
      withWidgetVisibility(DEFAULT_DASHBOARD_PREFERENCES, 'wv-daily', false),
      'daily-fractals',
      false
    )

    expect(withWidgetVisibility(preferences, 'wv-daily', true).hiddenWidgets).toEqual(['daily-fractals'])
  })

  it('test_withWidgetVisibility_doesNotMutateInput', () => {
    const preferences = { hiddenWidgets: [] }

    withWidgetVisibility(preferences, 'wv-daily', false)

    expect(preferences.hiddenWidgets).toEqual([])
  })
})
