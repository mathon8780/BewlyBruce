import { afterEach, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createI18n } from 'vue-i18n'

import Input from '~/components/Input.vue'
import Settings from '~/components/Settings/Settings.vue'
import { settings } from '~/logic'
import { canLoadFont, fontDefaults } from '~/logic/fontSettings'

vi.mock('~/logic', async () => {
  const { ref } = await import('vue')
  const { fontDefaults } = await import('~/logic/fontSettings')
  return { settings: ref({ ...fontDefaults }) }
})
vi.mock('~/logic/fontSettings', async load => ({
  ...await load<typeof import('~/logic/fontSettings')>(),
  canLoadFont: vi.fn(),
}))
vi.mock('~/composables/useModalFocus', () => ({ useModalFocus: vi.fn() }))
vi.mock('~/utils/transformer', () => ({ createTransformer: () => ({ update: vi.fn() }) }))
vi.mock('~/components/Settings/DesktopAndDock/DesktopAndDock.vue', () => ({ __esModule: true, default: { template: '<div />' } }))

afterEach(() => {
  vi.useRealTimers()
  vi.resetAllMocks()
  settings.value.latinFont = fontDefaults.latinFont
})

async function mountSettings() {
  const app = createApp(Settings).use(createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false }))
  app.component('OverlayScrollbarsComponent', { methods: { osInstance: () => undefined }, template: '<div><slot /></div>' })
  app.component('Radio', { template: '<div />' })
  app.component('Select', { template: '<div />' })
  app.component('Input', Input)
  const root = document.createElement('div')
  app.mount(root)
  await vi.waitFor(() => expect(root.querySelector('#latinFont')).not.toBeNull())
  vi.useFakeTimers()
  const input = root.querySelector<HTMLInputElement>('#latinFont')!
  function enter(value: string) {
    input.value = value
    input.dispatchEvent(new Event('input'))
  }
  return { app, root, input, enter }
}

it('finishes font validation when switching away from General before debounce expires', async () => {
  const { app, root, enter } = await mountSettings()
  try {
    vi.mocked(canLoadFont).mockResolvedValue(true)
    enter('Local Font')
    root.querySelectorAll<HTMLAnchorElement>('aside a')[1].click()
    await nextTick()
    expect(root.querySelector('#latinFont')).toBeNull()
    await vi.advanceTimersByTimeAsync(350)
    expect(settings.value.latinFont.family).toBe('Local Font')
  }
  finally {
    app.unmount()
  }
})

it('ignores stale font checks and keeps the previous selection for missing fonts', async () => {
  const { app, enter, input } = await mountSettings()
  try {
    const earlier = Promise.withResolvers<boolean>()
    vi.mocked(canLoadFont).mockReturnValueOnce(earlier.promise).mockResolvedValueOnce(false)
    enter('Earlier')
    await vi.advanceTimersByTimeAsync(350)
    enter('Missing')
    earlier.resolve(true)
    await vi.advanceTimersByTimeAsync(350)
    expect(settings.value.latinFont).toEqual(fontDefaults.latinFont)
    expect(input.getAttribute('aria-invalid')).toBe('true')
  }
  finally {
    app.unmount()
  }
})
