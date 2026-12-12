import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { App, Component } from 'vue'
import { createApp, nextTick } from 'vue'
import { createI18n } from 'vue-i18n'

import HistoryPop from '~/components/TopBar/components/HistoryPop.vue'
import MomentsPop from '~/components/TopBar/components/MomentsPop.vue'
import NotificationsPop from '~/components/TopBar/components/NotificationsPop.vue'
import WatchLaterPop from '~/components/TopBar/components/WatchLaterPop.vue'

const mock = vi.hoisted(() => ({
  list: vi.fn(),
  deleteHistory: vi.fn(),
  save: vi.fn(),
  remove: vi.fn(),
  error: vi.fn(),
}))
vi.mock('~/utils/api', () => ({
  default: {
    notification: {
      getUnreadMsg: async () => ({ code: 0, data: { recv_reply: 12, at: 13, recv_like: 14, sys_msg: 15 } }),
      getUnreadDm: async () => ({ code: 0, data: { follow_unread: 16 } }),
    },
    history: { getHistoryList: mock.list, deleteHistoryItem: mock.deleteHistory },
    moment: { getTopBarMoments: mock.list },
    watchlater: { getAllWatchLaterList: mock.list, saveToWatchLater: mock.save, removeFromWatchLater: mock.remove },
  },
}))
vi.mock('~/composables/useNotification', () => ({ useNotification: () => ({ error: mock.error }) }))
vi.mock('~/logic', () => ({ settings: { value: {} } }))
vi.mock('~/logic/chargeExclusive', () => ({ shouldHideChargeExclusive: () => false }))
vi.mock('~/logic/blockedUploaders', () => ({ filterBlockedUploaders: (items: unknown[]) => items }))
vi.mock('~/utils/main', () => ({ getCSRF: () => 'token', scrollToTop: vi.fn(), removeHttpFromUrl: (url: string) => url }))
vi.mock('~/utils/dataFormatter', () => ({ calcCurrentTime: () => '' }))
vi.mock('~/components/Tooltip.vue', () => ({ default: { template: '<span><slot /></span>' } }))
vi.mock('~/components/Progress.vue', () => ({ default: { template: '<div />' } }))
vi.mock('~/components/Loading.vue', () => ({ default: { template: '<div />' } }))
vi.mock('~/components/Empty.vue', () => ({ default: { template: '<div />' } }))

let app: App
beforeEach(() => vi.resetAllMocks())
afterEach(() => app?.unmount())

async function mount(component: Component, expected = 'video-1') {
  const root = document.createElement('div')
  app = createApp(component)
  app.use(createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false }))
  app.component('ALink', { template: '<div><slot /></div>' })
  app.component('Button', { template: '<button><slot /></button>' })
  app.component('VideoListModeration', { template: '<div />' })
  app.mount(root)
  await vi.waitFor(() => expect(root.textContent).toContain(expected))
  return root
}

function historyItem(kid: number) {
  return { kid, title: `video-${kid}`, view_at: 100 - kid, history: { business: 'archive', oid: kid } }
}

it('retains the history cursor when every loaded row is removed', async () => {
  const list = Array.from({ length: 20 }, (_, i) => historyItem(i + 1))
  mock.list.mockResolvedValueOnce({ code: 0, data: { list } })
    .mockResolvedValueOnce({ code: 0, data: { list: [historyItem(21)] } })
  mock.deleteHistory.mockResolvedValue({ code: 0 })
  const root = await mount(HistoryPop)
  const buttons = root.querySelectorAll<HTMLElement>('[i-mingcute\\:close-line]')
  expect(buttons.length).toBe(20)
  buttons.forEach(button => button.click())
  await nextTick()
  await nextTick()
  expect(mock.deleteHistory).toHaveBeenCalledTimes(20)
  root.querySelector('button')!.click()
  await vi.waitFor(() => expect(root.textContent).toContain('video-21'))
  expect(mock.list).toHaveBeenLastCalledWith({ type: 'archive', view_at: 80 })
})

it('reports a rejected history deletion and a failed watch-later request without removing cards', async () => {
  mock.list.mockResolvedValueOnce({ code: 0, data: { list: [historyItem(1)] } })
  mock.deleteHistory.mockResolvedValue({ code: -1 })
  const history = await mount(HistoryPop)
  history.querySelector<HTMLElement>('[i-mingcute\\:close-line]')!.click()
  await vi.waitFor(() => expect(mock.error).toHaveBeenCalledOnce())
  expect(history.textContent).toContain('video-1')
  app.unmount()

  mock.list.mockResolvedValueOnce({ code: 0, data: { list: [{ aid: 1, title: 'video-1', owner: {} }] } })
  mock.remove.mockRejectedValue(new Error('offline'))
  const later = await mount(WatchLaterPop)
  later.querySelector<HTMLElement>('[i-mingcute\\:close-line]')!.click()
  await vi.waitFor(() => expect(mock.error).toHaveBeenCalledTimes(2))
  expect(later.textContent).toContain('video-1')
})

it('serializes duplicate clicks per video while allowing other videos to change', async () => {
  const items = [1, 2].map(rid => ({ rid, title: `video-${rid}`, author: {} }))
  mock.list.mockResolvedValue({ code: 0, data: { items, has_more: false } })
  const saved = Promise.withResolvers<{ code: number }>()
  mock.save.mockReturnValue(saved.promise)
  mock.remove.mockResolvedValue({ code: 0 })
  const root = await mount(MomentsPop)
  const buttons = root.querySelectorAll<HTMLElement>('[i-mingcute\\:carplay-line]')
  expect(buttons.length).toBe(2)
  const first = buttons[0].parentElement!.parentElement!
  first.click()
  first.click()
  buttons[1].click()
  expect(mock.save).toHaveBeenCalledTimes(2)
  saved.resolve({ code: 0 })
  await nextTick()
  await nextTick()
  first.click()
  first.click()
  expect(mock.remove).toHaveBeenCalledExactlyOnceWith({ aid: 1, csrf: 'token' })
  await nextTick()
  await nextTick()
  expect(root.querySelectorAll('[i-mingcute\\:carplay-line]')).toHaveLength(1)
})

it('renders notification counts after both asynchronous sources resolve', async () => {
  const root = await mount(NotificationsPop, '16')
  const badges = Array.from(root.querySelectorAll<HTMLElement>('[style*="visibility: visible"]'), badge => badge.textContent)
  expect(badges).toEqual(['12', '13', '14', '15', '16'])
})
