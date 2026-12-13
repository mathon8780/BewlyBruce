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
    patchDelFavoriteResources: vi.fn(),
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
vi.mock('~/components/VirtualFeed.vue', () => ({
  default: { props: ['items'], template: '<div><slot v-for="(item, index) in items" :item="item" :index="index" /></div>' },
}))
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
  vi.unstubAllGlobals()
})

async function mountOwnFolder() {
  app = createApp(Favorites)
  app.component('Button', Button)
  app.component('Empty', { template: '<div />' })
  app.component('Input', { template: '<input>' })
  app.component('Loading', { template: '<div />' })
  app.component('Tooltip', { template: '<div />' })
  app.component('VideoCard', { props: ['video'], template: '<div :data-video="video.id"><slot name="coverTopLeft" /></div>' })
  app.use(createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false }))
  app.mount(document.body.appendChild(document.createElement('div')))
  await vi.waitFor(() => expect(titles()).toEqual(['Own folder']))
}

async function mountSavedList() {
  await mountOwnFolder()
  document.querySelector<HTMLButtonElement>('.category-actions button[aria-pressed]')!.click()
  await vi.waitFor(() => expect(titles()).toEqual([folder.title, season.title, anotherSeason.title]))
}

function resources(...ids: number[]) {
  const medias = ids.map(id => ({ id, type: 2, link: '', fav_time: 100, upper: {}, cnt_info: {} }))
  return { code: 0, data: { info: { cover: '', media_count: ids.length }, medias, has_more: false } }
}

function removeButton(id: number) {
  return document.querySelector<HTMLButtonElement>(`[data-video="${id}"] button`)
}

it('keeps confirmed removals hidden when consecutive folder reads lag behind', async () => {
  vi.stubGlobal('confirm', () => true)
  favorite.getFavoriteResources.mockResolvedValueOnce(resources(1, 2, 3))
    .mockResolvedValueOnce(resources(1, 2, 3))
    .mockResolvedValueOnce(resources(2, 3))
  favorite.patchDelFavoriteResources.mockResolvedValue({ code: 0 })
  await mountOwnFolder()
  removeButton(1)!.click()
  await nextTick()
  await vi.waitFor(() => expect(removeButton(2)?.disabled).toBe(false))
  expect(removeButton(1)).toBeNull()
  removeButton(2)!.click()
  await nextTick()
  await vi.waitFor(() => expect(removeButton(3)?.disabled).toBe(false))
  expect(removeButton(1)).toBeNull()
  expect(removeButton(2)).toBeNull()
  expect(favorite.patchDelFavoriteResources).toHaveBeenCalledTimes(2)
})

it('shows a newer favorite of the same video', async () => {
  vi.stubGlobal('confirm', () => true)
  const newer = resources(1)
  newer.data.medias[0].fav_time++
  favorite.getFavoriteResources.mockResolvedValueOnce(resources(1)).mockResolvedValueOnce(newer)
  favorite.patchDelFavoriteResources.mockResolvedValue({ code: 0 })
  await mountOwnFolder()
  removeButton(1)!.click()
  await vi.waitFor(() => expect(favorite.getFavoriteResources).toHaveBeenCalledTimes(2))
  expect(removeButton(1)?.disabled).toBe(false)
})

it('keeps the card visible when unfavoriting fails', async () => {
  vi.stubGlobal('confirm', () => true)
  favorite.getFavoriteResources.mockResolvedValue(resources(1))
  favorite.patchDelFavoriteResources.mockResolvedValue({ code: -1 })
  await mountOwnFolder()
  removeButton(1)!.click()
  await vi.waitFor(() => expect(error).toHaveBeenCalledOnce())
  expect(removeButton(1)?.disabled).toBe(false)
})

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
    expect.objectContaining({
      props: expect.objectContaining({
        title: 'favorites.unfollow_success',
        detail: season.title,
        undoLabel: 'common.undo',
        undo: { title: 'favorites.subscription_restored', run: expect.any(Function) },
      }),
    }),
    expect.objectContaining({ position: 'bottom-right', timeout: false }),
  )

  const { promise: restore, resolve: completeRestore } = Promise.withResolvers<{ code: number }>()
  favorite.followFavoriteSeason.mockReturnValueOnce(restore)
  vi.useFakeTimers()
  const { component, props } = success.mock.calls[0][0]
  const onCloseToast = vi.fn()
  const notification = createApp(component, { ...props, onCloseToast })
  const notificationRoot = document.body.appendChild(document.createElement('div'))
  try {
    notification.mount(notificationRoot)
    const title = notificationRoot.querySelector('.notice-title')!
    expect(title.textContent).toBe('favorites.unfollow_success')
    expect(notificationRoot.querySelector('.notice-detail-text')?.textContent).toBe(season.title)
    await vi.advanceTimersByTimeAsync(4900)
    notificationRoot.querySelector<HTMLButtonElement>('.notice-undo')!.click()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onCloseToast).not.toHaveBeenCalled()
    expect(title.textContent).toBe('common.undo_pending')
    expect(notificationRoot.querySelector('.notice-progress-paused')).not.toBeNull()
    completeRestore({ code: 0 })
    await vi.advanceTimersByTimeAsync(0)
    expect(title.textContent).toBe('favorites.subscription_restored')
    expect(notificationRoot.querySelector('.notice-undo')).toBeNull()
    await vi.advanceTimersByTimeAsync(4999)
    expect(onCloseToast).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(onCloseToast).toHaveBeenCalledOnce()
  }
  finally {
    notification.unmount()
    notificationRoot.remove()
  }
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
  expect(error).toHaveBeenCalledWith(
    expect.objectContaining({ props: expect.objectContaining({ title: 'common.operation_failed', detail: folder.title }) }),
    expect.objectContaining({ timeout: false }),
  )
  expect(titles()).toEqual([folder.title, season.title, anotherSeason.title])
  expect(success).not.toHaveBeenCalled()
  await armUnfollow(grip)
  grip.click()
  await vi.waitFor(() => expect(document.querySelector('.category-button[aria-current="true"] .category-title')?.textContent).toBe(season.title))
  expect(titles()).toEqual([season.title, anotherSeason.title])
})

it('drags a grip immediately with the mouse and saves the dropped order', async () => {
  await mountSavedList()
  const grip = handle(0)
  const target = handle(2)
  // jsdom 不计算布局，模拟三行列表和鼠标命中的末行。
  document.querySelectorAll('.category-row').forEach((row, index) => {
    row.getBoundingClientRect = () => new DOMRect(0, index * 30, 200, 30)
  })
  const mouse = (type: string, clientY: number) => new MouseEvent(type, {
    clientX: 10,
    clientY,
    bubbles: true,
    cancelable: true,
  })
  Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => target })
  try {
    grip.dispatchEvent(mouse('mousedown', 10))
    document.dispatchEvent(mouse('mousemove', 20))
    await vi.waitFor(() => expect(document.querySelector('.category-row--dragged')).toBeTruthy())
    document.dispatchEvent(mouse('mousemove', 85))
    await vi.waitFor(() => expect(grip.closest('li')?.previousElementSibling === target.closest('li')).toBe(true))
  }
  finally {
    document.dispatchEvent(mouse('mouseup', 85))
    Reflect.deleteProperty(document, 'elementFromPoint')
  }
  await vi.waitFor(() => expect(titles()).toEqual([season.title, anotherSeason.title, folder.title]))
  expect(sendMessage).toHaveBeenCalledWith({ favoriteCategoryOrderUpdate: { account: '123', mode: 'reorder', keys: ['21:1', '21:2', '11:1'] } })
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

it('restores a subscription during a list reload and reports an order save failure separately', async () => {
  await mountSavedList()
  favorite.unfollowFavoriteSeason.mockResolvedValue({ code: 0 })
  favorite.followFavoriteSeason.mockResolvedValue({ code: 0 })
  const grip = handle(1)
  await armUnfollow(grip)
  grip.click()
  await vi.waitFor(() => expect(titles()).toEqual([folder.title, anotherSeason.title]))

  const switchList = document.querySelector<HTMLButtonElement>('.category-actions button[aria-pressed]')!
  switchList.click()
  await vi.waitFor(() => expect(titles()).toEqual(['Own folder']))
  const { promise: loadingList, resolve: completeList } = Promise.withResolvers()
  favorite.getCollectedFolders.mockReturnValueOnce(loadingList)
  switchList.click()
  const orderError = new Error('Order save failed')
  sendMessage.mockImplementation(async ({ favoriteCategoryOrderUpdate }) => {
    if (favoriteCategoryOrderUpdate?.mode === 'reorder')
      throw orderError
    return favoriteCategoryOrderUpdate?.keys
  })
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const result = success.mock.calls[0][0].props.undo.run()
    expect(favorite.followFavoriteSeason).toHaveBeenCalledExactlyOnceWith({ season_id: season.id, csrf: 'token' })
    completeList({ code: 0, data: { list: [folder, anotherSeason], has_more: false } })
    await expect(result).resolves.toEqual({ title: 'favorites.restored_order_failed', tone: 'warning' })
    expect(titles()).toEqual([folder.title, season.title, anotherSeason.title])
    expect(log).toHaveBeenCalledWith('Failed to save restored collection order', orderError)
  }
  finally {
    log.mockRestore()
  }
})

it('keeps the undo action available when the restore request fails', async () => {
  await mountSavedList()
  favorite.unfollowFavoriteSeason.mockResolvedValue({ code: 0 })
  favorite.followFavoriteSeason.mockRejectedValueOnce(new Error('Request failed')).mockResolvedValueOnce({ code: 0 })
  const grip = handle(1)
  await armUnfollow(grip)
  grip.click()
  await vi.waitFor(() => expect(titles()).toEqual([folder.title, anotherSeason.title]))
  const { component, props } = success.mock.calls[0][0]
  const notification = createApp(component, props)
  const root = document.body.appendChild(document.createElement('div'))
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    notification.mount(root)
    root.querySelector<HTMLButtonElement>('.notice-undo')!.click()
    await vi.waitFor(() => expect(root.querySelector('.notice-title')?.textContent).toBe('common.undo_failed'))
    expect(root.querySelector<HTMLButtonElement>('.notice-undo')?.disabled).toBe(false)
    expect(titles()).toEqual([folder.title, anotherSeason.title])
    root.querySelector<HTMLButtonElement>('.notice-undo')!.click()
    await vi.waitFor(() => expect(root.querySelector('.notice-title')?.textContent).toBe('favorites.subscription_restored'))
    expect(titles()).toEqual([folder.title, season.title, anotherSeason.title])
  }
  finally {
    notification.unmount()
    root.remove()
    log.mockRestore()
  }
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
