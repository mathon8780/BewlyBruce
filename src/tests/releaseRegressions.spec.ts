import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApp, h, nextTick, shallowRef } from 'vue'
import { createI18n } from 'vue-i18n'

import SearchBar from '~/components/SearchBar/SearchBar.vue'
import { useTopBarData } from '~/components/TopBar/useTopBarData'
import VirtualFeed from '~/components/VirtualFeed.vue'

const mocks = vi.hoisted(() => ({
  getHistory: vi.fn(),
  removeHistory: vi.fn(),
  getUnreadMsg: vi.fn(),
  getUnreadDm: vi.fn(),
  user: vi.fn(),
  moments: vi.fn(),
}))

vi.mock('~/logic', async () => {
  const { ref } = await import('vue')
  const { originalSettings } = await import('~/logic/settings')
  return { settings: ref(structuredClone(originalSettings)) }
})
vi.mock('~/components/SearchBar/searchHistoryProvider', () => ({
  getSearchHistory: mocks.getHistory,
  removeSearchHistory: mocks.removeHistory,
  addSearchHistory: vi.fn(),
  clearAllSearchHistory: vi.fn(),
}))
vi.mock('~/utils/api', () => ({
  default: {
    user: { getUserInfo: mocks.user },
    moment: { getTopBarNewMomentsCount: mocks.moments },
    notification: { getUnreadMsg: mocks.getUnreadMsg, getUnreadDm: mocks.getUnreadDm },
  },
}))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn() }) }))

const scrollbarRef = shallowRef<{ osInstance: () => { elements: () => { viewport: HTMLElement } } }>()
vi.mock('~/composables/useAppProvider', () => ({ useBewlyApp: () => ({ scrollbarRef }) }))
let app: App | undefined

beforeEach(() => {
  vi.resetAllMocks()
})

afterEach(() => {
  app?.unmount()
  app = undefined
  scrollbarRef.value = undefined
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

async function settle() {
  for (let tick = 0; tick < 12; tick++)
    await nextTick()
}

it('remeasures retained virtual rows after the first item changes', async () => {
  class StableRowObserver {
    private targets = new Set<Element>()
    constructor(private readonly notify: ResizeObserverCallback) {}

    observe(target: Element) {
      if (this.targets.has(target))
        return
      this.targets.add(target)
      queueMicrotask(() => {
        if (this.targets.has(target)) {
          const size = { inlineSize: 800, blockSize: 120 }
          this.notify(
            [{
              target,
              contentRect: new DOMRect(0, 0, 800, 120),
              borderBoxSize: [size],
              contentBoxSize: [size],
              devicePixelContentBoxSize: [size],
            }],
            this,
          )
        }
      })
    }

    unobserve(target: Element) {
      this.targets.delete(target)
    }

    disconnect() {
      this.targets.clear()
    }
  }
  vi.stubGlobal('ResizeObserver', StableRowObserver)
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const viewport = document.createElement('div')
  Object.defineProperty(viewport, 'clientHeight', { value: 300 })
  scrollbarRef.value = { osInstance: () => ({ elements: () => ({ viewport }) }) }
  const items = shallowRef(Array.from({ length: 30 }, (_, id) => id))
  app = createApp({
    render: () => h(VirtualFeed<number>, { items: items.value, itemKey: item => item }, { default: ({ item }: { item: number }) => h('p', String(item)) }),
  })
  const target = document.body.appendChild(document.createElement('main'))
  app.mount(target)
  await settle()
  const root = target.firstElementChild!
  function estimatedHeight() {
    const spacer = root.lastElementChild as HTMLElement
    return Number.parseInt(spacer.style.height, 10) + root.querySelectorAll('[data-feed-row]').length * 120
  }
  expect(estimatedHeight()).toBe(3600)

  items.value = [-1, ...items.value.slice(1)]
  await settle()
  expect(estimatedHeight()).toBe(3600)
})

it('keeps a confirmed search-history deletion when the input is focused again', async () => {
  const removed = { value: 'Removed result', timestamp: 1 }
  mocks.getHistory.mockResolvedValue([removed])
  let confirmDeletion!: (items: typeof removed[]) => void
  mocks.removeHistory.mockImplementation(() => new Promise(resolve => (confirmDeletion = resolve)))
  app = createApp(SearchBar).use(createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false }))
  const target = document.body.appendChild(document.createElement('main'))
  app.mount(target)
  const input = target.querySelector('input')!
  input.dispatchEvent(new FocusEvent('focus'))
  await settle()
  target.querySelector<HTMLButtonElement>('.history-item button')!.click()
  expect(mocks.removeHistory).toHaveBeenCalledExactlyOnceWith(removed.value)

  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  await nextTick()
  input.dispatchEvent(new FocusEvent('focus'))
  await settle()
  expect(mocks.getHistory).toHaveBeenCalledOnce()
  confirmDeletion([])
  await vi.waitFor(() => expect(target.querySelector('.history-item')).toBeNull())
})

it('refreshes successful unread counts while preserving an unavailable source', async () => {
  mocks.user.mockResolvedValue({ code: 0, data: { mid: 1 } })
  mocks.moments.mockResolvedValue({ code: 0, data: { update_info: { item: { count: 3 } } } })
  mocks.getUnreadMsg.mockResolvedValueOnce({ code: 0, data: { reply: 4, up: 12 } })
  mocks.getUnreadDm.mockResolvedValueOnce({ code: -403 })
  const data = mountTopBarData()
  await settle()
  expect(data.unReadMessageCount.value).toBe(4)
  expect(data.newMomentsCount.value).toBe(3)

  mocks.getUnreadMsg.mockRejectedValueOnce(new Error('offline'))
  mocks.getUnreadDm.mockResolvedValueOnce({ code: 0, data: { follow_unread: 2 } })
  await data.getUnreadMessageCount()
  expect(data.unReadMessageCount.value).toBe(6)
})

function mountTopBarData() {
  let data!: ReturnType<typeof useTopBarData>
  app = createApp({
    setup() {
      data = useTopBarData()
      return () => h('header')
    },
  })
  app.mount(document.createElement('div'))
  return data
}

it('discards previous account totals and late replies when returning to the tab', async () => {
  const late = Promise.withResolvers<unknown>()
  mocks.user.mockResolvedValueOnce({ code: 0, data: { mid: 1 } })
    .mockResolvedValueOnce({ code: 0, data: { mid: 2 } })
    .mockResolvedValueOnce({ code: -101 })
  mocks.moments.mockResolvedValue({ code: 0, data: {} })
  mocks.getUnreadMsg.mockResolvedValueOnce({ code: 0, data: { reply: 7 } })
    .mockReturnValueOnce(late.promise)
    .mockResolvedValueOnce({ code: -403 })
  mocks.getUnreadDm.mockResolvedValue({ code: 0, data: { follow_unread: 1 } })
  document.cookie = 'DedeUserID=1'
  vi.useFakeTimers()
  try {
    const data = mountTopBarData()
    await settle()
    expect(data.unReadMessageCount.value).toBe(8)
    const oldRequest = data.getUnreadMessageCount()
    document.cookie = 'DedeUserID=2'
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    expect(data.userInfo.value.mid).toBe(2)
    late.resolve({ code: 0, data: { reply: 20 } })
    await oldRequest
    expect(data.unReadMessageCount.value).toBe(1)
    await vi.advanceTimersByTimeAsync(300_000)
    expect(data.isLogin.value).toBe(false)
    expect(data.unReadMessageCount.value).toBe(0)
  }
  finally {
    document.cookie = 'DedeUserID=; Max-Age=0'
    vi.useRealTimers()
  }
})
