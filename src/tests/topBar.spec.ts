import { expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'

import FavoritesPop from '~/components/TopBar/components/FavoritesPop.vue'
import { usePopupPagination } from '~/components/TopBar/usePopupPagination'
import { useTopBarLayout } from '~/components/TopBar/useTopBarLayout'

const pointer = vi.hoisted(() => ({ value: false }))
vi.mock('@vueuse/core', async load => ({
  ...await load<typeof import('@vueuse/core')>(),
  useMouseInElement: () => ({ isOutside: pointer }),
}))
const resources = vi.hoisted(() => vi.fn())
vi.mock('~/utils/main', () => ({
  isHomePage: () => false,
  getUserID: () => '1',
  removeHttpFromUrl: (value: string) => value,
  scrollToTop: vi.fn(),
}))
vi.mock('~/utils/api', () => ({
  default: {
    favorite: {
      getFavoriteCategories: async () => ({ code: 0, data: { list: [{ id: 9, title: '收藏夹' }] } }),
      getFavoriteResources: resources,
    },
  },
}))
vi.mock('~/utils/dataFormatter', () => ({ calcCurrentTime: () => '' }))
vi.mock('~/logic/blockedUploaders', () => ({
  filterBlockedUploaders: (items: { id: number }[]) => items.filter(item => item.id !== 2),
}))
vi.mock('~/components/Loading.vue', () => ({ default: { template: '<div />' } }))
vi.mock('~/components/Empty.vue', () => ({ default: { template: '<div />' } }))
vi.mock('~/logic', () => ({ settings: { value: { autoHideTopBar: true } } }))
vi.mock('~/composables/useAppProvider', () => ({
  useBewlyApp: () => ({ activatedPage: ref('home'), reachTop: ref(true) }),
}))

it('keeps the header under the pointer and auto-hides only outside it', async () => {
  let layout!: ReturnType<typeof useTopBarLayout>
  const app = createApp({
    setup() {
      layout = useTopBarLayout(ref(null), () => true)
      return () => h('header')
    },
  })
  app.mount(document.createElement('div'))
  await nextTick()
  try {
    document.documentElement.scrollTop = 50
    layout.handleScroll()
    expect(layout.hideTopBar.value).toBe(false)
    pointer.value = true
    document.documentElement.scrollTop = 80
    layout.handleScroll()
    expect(layout.hideTopBar.value).toBe(true)
    document.documentElement.scrollTop = 30
    layout.handleScroll()
    expect(layout.hideTopBar.value).toBe(false)
  }
  finally {
    document.documentElement.scrollTop = 0
    app.unmount()
  }
})

it('offers manual pagination without overflow and stops scrolling requests when unavailable', async () => {
  const load = vi.fn()
  const ready = ref(true)
  const container = document.createElement('div')
  const app = createApp({
    setup() {
      const viewport = ref<HTMLElement>()
      const more = usePopupPagination(viewport, () => ready.value, load)
      return () => h('div', { ref: viewport }, more.value ? h('button', { onClick: load }) : undefined)
    },
  })
  app.mount(container)
  await nextTick()
  const viewport = container.firstElementChild!
  container.querySelector('button')!.click()
  viewport.dispatchEvent(new Event('scroll'))
  expect(load).toHaveBeenCalledTimes(2)
  ready.value = false
  await nextTick()
  viewport.dispatchEvent(new Event('scroll'))
  expect(container.querySelector('button')).toBeNull()
  expect(load).toHaveBeenCalledTimes(2)
  app.unmount()
})

it('can reach the next favorites page when filtering leaves just one visible card', async () => {
  const video = (id: number) => ({ id, link: '', upper: { name: 'UP' }, title: `video-${id}` })
  resources.mockResolvedValueOnce({ code: 0, data: { medias: [video(1), video(2)], has_more: true } })
    .mockResolvedValueOnce({ code: 0, data: { medias: [video(3)], has_more: false } })
  const container = document.createElement('div')
  const app = createApp(FavoritesPop)
  app.config.globalProperties.$t = (key: string) => key
  app.component('ALink', { template: '<a><slot /></a>' })
  app.component('Button', { template: '<button><slot /></button>' })
  app.component('VideoListModeration', { template: '<div />' })
  app.mount(container)
  try {
    await vi.waitFor(() => expect(container.textContent).toContain('video-1'))
    expect(container.textContent).not.toContain('video-2')
    container.querySelector('button')!.click()
    await vi.waitFor(() => expect(container.textContent).toContain('video-3'))
    expect(resources).toHaveBeenLastCalledWith({ media_id: 9, pn: 2 })
    expect(container.querySelector('button')).toBeNull()
  }
  finally {
    app.unmount()
  }
})
