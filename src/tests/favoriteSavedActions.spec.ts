import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { createApp, nextTick } from 'vue'
import { createI18n } from 'vue-i18n'

import Button from '~/components/Button.vue'
import Favorites from '~/contentScripts/views/Favorites/Favorites.vue'

const { favorite, sendMessage, success, error } = vi.hoisted(() => ({
  favorite: {
    getFavoriteCategories: vi.fn(),
    getCollectedFolders: vi.fn(),
    getFavoriteResources: vi.fn(),
    getFavoriteSeason: vi.fn(),
    unfollowFavoriteSeason: vi.fn(),
    followFavoriteSeason: vi.fn(),
    unfollowFavoriteFolder: vi.fn(),
    followFavoriteFolder: vi.fn(),
  },
  sendMessage: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}))

vi.mock('~/utils/api', () => ({ default: { favorite } }))
vi.mock('~/utils/main', () => ({ getUserID: () => '123', getCSRF: () => 'token', removeHttpFromUrl: (url: string) => url }))
vi.mock('~/logic', () => ({ settings: { value: {} } }))
vi.mock('~/logic/blockedUploaders', () => ({ blockedUploaders: [], isUploaderBlocked: () => false }))
vi.mock('~/components/VirtualFeed.vue', () => ({ default: { template: '<div />' } }))
vi.mock('~/composables/useAppProvider', () => ({
  useBewlyApp: () => ({ mainAppRef: document.body, handleBackToTop: vi.fn(), handleReachBottom: vi.fn(), handlePageRefresh: vi.fn() }),
}))
vi.mock('webextension-polyfill', () => ({ default: { runtime: { sendMessage }, storage: { local: { get: vi.fn(async () => ({})) } } } }))
vi.mock('vue-toastification', () => ({ POSITION: { BOTTOM_RIGHT: 'bottom-right' }, useToast: () => ({ success, error }) }))

const folder = { id: 1, mid: 444, type: 11, title: 'Folder', media_count: 99 }
const season = { id: 1, mid: 555, type: 21, title: 'A very long collection title', media_count: 1234 }
const anotherSeason = { ...season, id: 2, title: 'Another collection' }
let app: App | undefined

beforeEach(() => {
  vi.resetAllMocks()
  favorite.getFavoriteCategories.mockResolvedValue({ code: 0, data: { list: [{ id: 9, attr: 0, title: 'Own folder', media_count: 0 }] } })
  favorite.getCollectedFolders.mockResolvedValue({ code: 0, data: { list: [folder, season, anotherSeason], has_more: false } })
  favorite.getFavoriteResources.mockResolvedValue({ code: 0, data: { info: { cover: '', media_count: 101 }, has_more: false } })
  favorite.getFavoriteSeason.mockResolvedValue({ code: 0, data: { info: { title: '', media_count: 0 } } })
  sendMessage.mockImplementation(async ({ favoriteCategoryOrderUpdate }) => favoriteCategoryOrderUpdate?.keys)
})

afterEach(() => {
  app?.unmount()
  document.body.replaceChildren()
  app = undefined
  vi.useRealTimers()
})

async function mountSavedList() {
  app = createApp(Favorites)
  app.component('Button', Button)
  app.component('Empty', { template: '<div />' })
  app.component('Input', { template: '<input>' })
  app.component('Loading', { template: '<div />' })
  app.component('Tooltip', { template: '<div />' })
  app.component('VideoCard', { template: '<div />' })
  app.use(createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false }))
  app.mount(document.body.appendChild(document.createElement('div')))
  await vi.waitFor(() => expect(titles()).toEqual(['Own folder']))
  document.querySelector<HTMLButtonElement>('.category-actions button[aria-pressed]')!.click()
  await vi.waitFor(() => expect(titles()).toEqual([folder.title, season.title, anotherSeason.title]))
}

function titles() {
  return [...document.querySelectorAll('.category-row .category-title')].map(title => title.textContent)
}

function handle(index: number) {
  return document.querySelectorAll<HTMLButtonElement>('.category-drag-handle')[index]
}

async function armUnfollow(grip: HTMLButtonElement) {
  grip.click()
  await nextTick()
  expect(grip.classList.contains('category-drag-handle--armed')).toBe(true)
}

it('unsubscribes a collection directly on the second click and restores it in place when undone', async () => {
  await mountSavedList()
  await vi.waitFor(() => expect([...document.querySelectorAll('.category-count')].map(count => count.textContent)).toEqual(['101', '1234', '1234']))
  favorite.unfollowFavoriteSeason.mockResolvedValue({ code: 0 })
  favorite.followFavoriteSeason.mockResolvedValue({ code: 0 })
  const grip = handle(1)
  await armUnfollow(grip)
  expect(favorite.unfollowFavoriteSeason).not.toHaveBeenCalled()
  grip.click()
  await vi.waitFor(() => expect(titles()).toEqual([folder.title, anotherSeason.title]))
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(favorite.unfollowFavoriteSeason).toHaveBeenCalledExactlyOnceWith({ season_id: season.id, csrf: 'token' })
  expect(success).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ props: expect.objectContaining({ undoLabel: 'common.undo', undo: expect.any(Function) }) }),
    expect.objectContaining({ position: 'bottom-right' }),
  )

  expect(await success.mock.calls[0][0].props.undo()).toBe(true)
  await nextTick()
  expect(favorite.followFavoriteSeason).toHaveBeenCalledExactlyOnceWith({ season_id: season.id, csrf: 'token' })
  expect(titles()).toEqual([folder.title, season.title, anotherSeason.title])
})

it('keeps the active folder when unsubscribing fails and selects the next row on retry', async () => {
  await mountSavedList()
  favorite.unfollowFavoriteFolder.mockResolvedValueOnce({ code: -1 }).mockResolvedValueOnce({ code: 0 })
  const grip = handle(0)
  await armUnfollow(grip)
  grip.click()
  await vi.waitFor(() => expect(error).toHaveBeenCalledOnce())
  expect(titles()).toEqual([folder.title, season.title, anotherSeason.title])
  expect(success).not.toHaveBeenCalled()
  await armUnfollow(grip)
  grip.click()
  await vi.waitFor(() => expect(document.querySelector('.category-button[aria-current="true"] .category-title')?.textContent).toBe(season.title))
  expect(titles()).toEqual([season.title, anotherSeason.title])
})

it('does not arm the unsubscribe control after a long press and allows keyboard reordering', async () => {
  await mountSavedList()
  const grip = handle(0)
  const press = new Event('pointerdown')
  const click = new MouseEvent('click', { detail: 1, bubbles: true })
  Object.defineProperty(click, 'timeStamp', { value: press.timeStamp + 350 })
  grip.dispatchEvent(press)
  grip.dispatchEvent(click)
  await nextTick()
  expect(grip.classList.contains('category-drag-handle--armed')).toBe(false)

  grip.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  await vi.waitFor(() => expect(titles()).toEqual([season.title, folder.title, anotherSeason.title]))
  expect(sendMessage).toHaveBeenCalledWith({ favoriteCategoryOrderUpdate: { account: '123', mode: 'reorder', keys: ['21:1', '11:1', '21:2'] } })
})

it('disarms the unsubscribe control after three seconds and requires two fresh clicks', async () => {
  await mountSavedList()
  vi.useFakeTimers()

  const grip = handle(1)
  grip.click()
  await vi.advanceTimersByTimeAsync(2999)
  expect(grip.classList.contains('category-drag-handle--armed')).toBe(true)
  await vi.advanceTimersByTimeAsync(1)
  expect(grip.classList.contains('category-drag-handle--armed')).toBe(false)

  await armUnfollow(grip)
  expect(favorite.unfollowFavoriteSeason).not.toHaveBeenCalled()
})
