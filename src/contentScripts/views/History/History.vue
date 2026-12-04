<script setup lang="ts">
import { formatDate } from '@vueuse/core'
import { useI18n } from 'vue-i18n'

import VirtualFeed from '~/components/VirtualFeed.vue'
import { useBewlyApp } from '~/composables/useAppProvider'
import { useNotification } from '~/composables/useNotification'
import { provideVideoCardState } from '~/composables/useVideoCardState'
import { filterBlockedUploaders } from '~/logic/blockedUploaders'
import { shouldHideChargeExclusive } from '~/logic/chargeExclusive'
import type { HistoryResult, List as HistoryItem } from '~/models/history/history'
import { Business } from '~/models/history/history'
import type { HistorySearchResult } from '~/models/video/historySearch'
import { useMainStore } from '~/stores/mainStore'
import api from '~/utils/api'
import { boundedBackfill, requestGeneration } from '~/utils/boundedPagination'
import { calcCurrentTime } from '~/utils/dataFormatter'
import { getCSRF, removeHttpFromUrl } from '~/utils/main'

const { t } = useI18n()
const notify = useNotification()
const { setActivatedCover } = useMainStore()

const isLoading = ref(false)
const noMoreContent = ref(false)
const historyList = shallowRef<HistoryItem[]>([])
const visibleHistory = computed(() => filterBlockedUploaders(historyList.value, item => item.history.business === Business.ARCHIVE ? item.author_mid : undefined)
  .filter(item => !shouldHideChargeExclusive(item)))
const keyword = ref<string>()
const historyStatus = ref<boolean>()
const loadFailed = ref(false)
const windowFull = ref(false)
const isUpdating = ref(false)
const deletedKeys = new Set<HistoryItem['kid']>()
const { handlePageRefresh, handleReachBottom, haveScrollbar, handleBackToTop } = useBewlyApp()
const generation = requestGeneration()
const cardStates = provideVideoCardState()
const WINDOW_SIZE = 600
let currentPageNum = 1
let cursor = 0
let query = ''
let pauseStatusChanged = false
let alive = true
let pending: HistoryItem[] = []
const HistoryBusiness = computed(() => Business)

onMounted(() => {
  void getHistoryList()
  void getHistoryPauseStatus()
  handleReachBottom.value = loadMore
  handlePageRefresh.value = resetHistory
})
onBeforeUnmount(() => {
  alive = false
  generation.invalidate()
  if (handleReachBottom.value === loadMore)
    handleReachBottom.value = undefined
  if (handlePageRefresh.value === resetHistory)
    handlePageRefresh.value = undefined
})

function loadMore() {
  if (!loadFailed.value)
    void getHistoryList()
}

async function resetHistory() {
  if (!getCSRF())
    return
  generation.invalidate()
  cardStates.clear()
  deletedKeys.clear()
  isLoading.value = false
  historyList.value = []
  pending = []
  cursor = 0
  currentPageNum = 1
  noMoreContent.value = false
  windowFull.value = false
  await getHistoryList()
}

async function getHistoryList() {
  if (!alive || !getCSRF() || isLoading.value || noMoreContent.value || windowFull.value)
    return
  const token = generation.capture()
  const current = () => alive && generation.isCurrent(token)
  isLoading.value = true
  loadFailed.value = false
  try {
    await boundedBackfill({
      current,
      maxPages: 5,
      loadPage: async () => {
        const res: HistoryResult | HistorySearchResult = query
          ? await api.history.searchHistoryList({ pn: currentPageNum, keyword: query })
          : await api.history.getHistoryList({ type: 'all', view_at: cursor })
        if (!current())
          return { added: 0, done: true }
        if (res.code !== 0)
          throw new Error(res.message)
        const items = (res.data?.list ?? []) as unknown as HistoryItem[]
        currentPageNum++
        if (items.length)
          cursor = items[items.length - 1].view_at
        const seen = new Set(historyList.value.map(item => item.kid))
        const added = items.filter((item) => {
          if (seen.has(item.kid) || deletedKeys.has(item.kid))
            return false
          seen.add(item.kid)
          return true
        })
        const available = WINDOW_SIZE - historyList.value.length
        pending = added.slice(available)
        historyList.value = [...historyList.value, ...added.slice(0, available)]
        noMoreContent.value = items.length < 20
        windowFull.value = historyList.value.length >= WINDOW_SIZE
        if (!added.length && !noMoreContent.value)
          loadFailed.value = true
        return { added: added.length, done: noMoreContent.value || windowFull.value }
      },
      needsMore: async () => {
        await nextTick()
        return current() && (!visibleHistory.value.length || !await haveScrollbar())
      },
    })
  }
  catch {
    if (current())
      loadFailed.value = true
  }
  finally {
    if (current())
      isLoading.value = false
  }
}

async function continueWindow() {
  generation.invalidate()
  cardStates.clear()
  historyList.value = pending
  pending = []
  windowFull.value = false
  handleBackToTop()
  await getHistoryList()
}

function handleSearch() {
  query = keyword.value || ''
  handleBackToTop()
  void resetHistory()
}

async function runHistoryAction(action: () => Promise<{ code: number, message?: string }>, onSuccess: () => void) {
  if (isUpdating.value || !getCSRF())
    return
  isUpdating.value = true
  try {
    const response = await action()
    if (response.code !== 0)
      throw new Error(response.message)
    if (alive)
      onSuccess()
  }
  catch {
    if (alive)
      notify.error(t('common.operation_failed'))
  }
  finally {
    isUpdating.value = false
  }
}

function deleteHistoryItem(historyItem: HistoryItem) {
  void runHistoryAction(
    () => api.history.deleteHistoryItem({
      kid: `${historyItem.history.business}_${historyItem.history.oid}`,
      csrf: getCSRF(),
    }),
    () => {
      deletedKeys.add(historyItem.kid)
      historyList.value = historyList.value.filter(item => item.kid !== historyItem.kid)
      pending = pending.filter(item => item.kid !== historyItem.kid)
    },
  )
}

/**
 * Return the URL of the history item
 * @param item history item
 * @return {string} url
 */
function getHistoryUrl(item: HistoryItem): string {
  if (item.uri)
    return item.uri

  // Video
  if (item.history.business === Business.ARCHIVE) {
    if (item?.videos && item.videos > 0)
      return `https://www.bilibili.com/video/${item.history.bvid}?p=${item.history.page}`
    return `https://www.bilibili.com/video/${item.history.bvid}`
  }
  // Live
  else if (item.history.business === Business.LIVE) {
    return `https://live.bilibili.com/${item.history.oid}`
  }
  // Article
  else if (item.history.business === Business.ARTICLE || item.history.business === Business.ARTICLE_LIST) {
    if (item.history.cid === 0)
      return `https://www.bilibili.com/read/cv${item.history.oid}`
    else
      return `https://www.bilibili.com/read/cv${item.history.cid}`
  }
  return ''
}

function getHistoryItemCover(item: HistoryItem) {
  if (item.history.business === 'article' || item.history.business === 'article-list') {
    if (item.covers)
      return removeHttpFromUrl(`${item.covers[0]}`)
  }

  return removeHttpFromUrl(item.cover)
}

async function getHistoryPauseStatus() {
  if (!getCSRF())
    return
  try {
    const res = await api.history.getHistoryPauseStatus()
    if (res.code !== 0)
      throw new Error(res.message)
    if (alive && !pauseStatusChanged)
      historyStatus.value = res.data
  }
  catch {
    if (alive)
      notify.error(t('common.load_failed'))
  }
}

function setHistoryPauseStatus(isPause: boolean) {
  void runHistoryAction(
    () => api.history.setHistoryPauseStatus({ csrf: getCSRF(), switch: isPause }),
    () => {
      pauseStatusChanged = true
      historyStatus.value = isPause
    },
  )
}

function clearAllHistory() {
  void runHistoryAction(
    () => api.history.clearAllHistory({ csrf: getCSRF() }),
    () => {
      generation.invalidate()
      deletedKeys.clear()
      historyList.value = []
      pending = []
      isLoading.value = false
      windowFull.value = false
      noMoreContent.value = true
    },
  )
}

function handleClearAllWatchHistory() {
  const result = confirm(
    t('history.clear_all_watch_history_confirm'),
  )
  if (result)
    clearAllHistory()
}

function handlePauseWatchHistory() {
  const result = confirm(
    t('history.pause_watch_history_confirm'),
  )
  if (result)
    setHistoryPauseStatus(true)
}

function handleTurnOnWatchHistory() {
  const result = confirm(
    t('history.turn_on_watch_history_confirm'),
  )
  if (result)
    setHistoryPauseStatus(false)
}

function jumpToLoginPage() {
  location.href = 'https://passport.bilibili.com/login'
}

function handleMouseEnter(item: HistoryItem) {
  setActivatedCover(`${getHistoryItemCover(item)}@480w_270h_1c`)
}
</script>

<template>
  <div v-if="getCSRF()" flex="~ col md:row lg:row" gap-4>
    <main w="full md:60% lg:70% xl:75%" order="2 md:1 lg:1" mb-6>
      <h3 text="3xl $bew-text-1" font-bold mb-6>
        {{ $t('history.title') }}
      </h3>
      <!-- historyList -->
      <VirtualFeed :items="visibleHistory" :item-key="item => item.kid">
        <template #default="{ item: historyItem, index }">
          <div
            class="group" flex
            @mouseenter="handleMouseEnter(historyItem)"
          >
            <!-- time slot -->
            <div
              mr-8 px-4
              b-l="~ 2px dashed $bew-fill-2"
              group-hover:b-l="$bew-theme-color-40"
              shrink-0
              relative
              duration-300
              flex="important-xl:~ items-center justify-center"
              hidden
            >
              <!-- hidden lg:flex -->
              <!-- Dot -->
              <i
                pos="absolute left--1px"
                w-2
                h-2
                rounded-6
                bg="$bew-fill-3"
                group-hover:bg="$bew-theme-color"
                transform="~ translate-x--1/2"
                duration-300
              />
              <div
                text="sm $bew-text-3"
                group-hover:text="$bew-theme-color"
                bg="$bew-fill-1"
                group-hover:bg="$bew-theme-color-20"
                p="x-3 y-1"
                rounded-8
                duration-300
              >
                {{
                  formatDate(new Date(historyItem.view_at * 1000), 'YYYY-MM-DD HH:mm:ss')
                }}
              </div>
            </div>

            <section
              rounded="$bew-radius"
              flex="~ gap-6 col md:col lg:row items-start"
              relative
              group-hover:bg="$bew-fill-2"
              duration-300 w-full
              p-2 m-1
              content-visibility-auto
            >
              <ALink
                v-if="getHistoryUrl(historyItem)"
                type="videoCard"
                :href="getHistoryUrl(historyItem)"
                :aria-label="historyItem.show_title || historyItem.title"
                pos="absolute inset-0"
                z-1
                rounded="$bew-radius"
              />
              <!-- Cover -->
              <div
                pos="relative"
                bg="$bew-skeleton"
                w="full md:full lg:250px"
                flex="shrink-0"
                rounded="$bew-radius"
                overflow-hidden
                aspect-video
              >
                <img
                  w="full"
                  aspect-video
                  :src="`${getHistoryItemCover(historyItem)}@480w_270h_1c`"
                  :alt="historyItem.title"
                  :loading="index < 5 ? 'eager' : 'lazy'"
                  object-cover
                >

                <span
                  v-if="historyItem.history.business !== HistoryBusiness.ARCHIVE"
                  pos="absolute right-0 top-0"
                  bg="$bew-theme-color"
                  text="xs white"
                  p="x-2 y-1"
                  m-1
                  rounded="$bew-radius-half"
                >
                  <template
                    v-if="historyItem.history.business === HistoryBusiness.LIVE"
                  >
                    Livestreaming
                  </template>
                  <template
                    v-else-if="historyItem.history.business === HistoryBusiness.PGC"
                  >
                    PGC
                  </template>
                </span>

                <div
                  v-if="
                    historyItem.history.business === HistoryBusiness.ARCHIVE
                      || historyItem.history.business === HistoryBusiness.PGC
                  "
                  pos="absolute bottom-0 right-0"
                  bg="black opacity-60"
                  m="2"
                  p="x-2 y-1"
                  text="white xs"
                  rounded-8
                >
                  <!--  When progress = -1 means that the user watched the full video -->
                  {{
                    `${
                      historyItem.progress === -1
                        ? calcCurrentTime(historyItem.duration)
                        : calcCurrentTime(historyItem.progress)
                    } /
                      ${calcCurrentTime(historyItem.duration)}`
                  }}
                </div>
                <div w-full pos="absolute bottom-0" bg="white opacity-60">
                  <Progress
                    v-if="
                      historyItem.history.business === HistoryBusiness.ARCHIVE
                        || historyItem.history.business === HistoryBusiness.PGC
                    "
                    :percentage="
                      (historyItem.progress / historyItem.duration) * 100
                    "
                  />
                </div>
                <VideoListModeration
                  v-if="historyItem.history.business === HistoryBusiness.ARCHIVE"
                  :video-id="historyItem.history.oid"
                  :bvid="historyItem.history.bvid"
                  :uploader-mid="historyItem.author_mid"
                  :uploader-name="historyItem.author_name"
                  :uploader-avatar="historyItem.author_face"
                />
              </div>

              <!-- Description -->
              <div flex justify-between w-full h-full>
                <div flex="~ col">
                  <h3
                    class="keep-two-lines fixed-title-height"
                    overflow="hidden"
                    text="lg overflow-ellipsis"
                    :title="historyItem.show_title || historyItem.title"
                  >
                    {{ historyItem.show_title || historyItem.title }}
                  </h3>
                  <a
                    relative z-2
                    un-text="$bew-text-2 sm"
                    m="t-4 b-2"
                    flex="~ items-center"
                    cursor-pointer
                    w-fit
                    rounded="$bew-radius"
                    hover:color="$bew-theme-color"
                    hover:bg="$bew-theme-color-10"
                    duration-300
                    pr-2
                    :href="historyItem.author_mid ? `https://space.bilibili.com/${historyItem.author_mid}` : historyItem.uri" target="_blank"
                  >
                    <img
                      :src="
                        removeHttpFromUrl(`${historyItem.author_face
                          ? historyItem.author_face
                          : historyItem.cover}@40w_40h_1c`)
                      "
                      loading="lazy"
                      w-30px
                      aspect-square
                      object-cover
                      alt=""
                      rounded="1/2"
                      mr-2
                    >
                    {{
                      historyItem.author_name
                        ? historyItem.author_name
                        : historyItem.title
                    }}
                    <span
                      v-if="historyItem.live_status === 1"
                      text="$bew-theme-color"
                      flex
                      items-center
                      gap-1
                      m="l-2"
                    ><div i-tabler:live-photo />
                      Live
                    </span>
                  </a>
                  <div
                    display="xl:none"
                    flex items-center
                    text="$bew-text-3 sm"
                    mt-auto
                  >
                    <span text-xl mr-2 lh-0>
                      <i
                        v-if="historyItem.history.dt === 1 || historyItem.history.dt === 3 || historyItem.history.dt === 5 || historyItem.history.dt === 7"
                        i-mingcute:cellphone-line
                      />
                      <i v-if="historyItem.history.dt === 2" i-mingcute:tv-1-line />
                      <i
                        v-if="historyItem.history.dt === 4 || historyItem.history.dt === 6" i-mingcute:pad-line
                      />
                      <i v-if="historyItem.history.dt === 33" i-mingcute:tv-2-line />
                    </span>
                    <span>
                      {{
                        formatDate(new Date(historyItem.view_at * 1000), 'YYYY-MM-DD HH:mm:ss')
                      }}
                    </span>
                  </div>
                </div>

                <button
                  text="2xl $bew-text-3"
                  hover:color="$bew-theme-color"
                  relative z-2
                  opacity-0 group-hover:opacity-100 focus-visible:opacity-100
                  :aria-label="t('common.operation.delete')"
                  :disabled="isUpdating"
                  p-2
                  duration-300
                  @click.prevent.stop="deleteHistoryItem(historyItem)"
                >
                  <div i-tabler:trash />
                </button>
              </div>
            </section>
          </div>
        </template>
      </VirtualFeed>
      <Button v-if="windowFull && (!noMoreContent || pending.length)" class="my-4" @click="continueWindow">
        {{ $t('common.continue_browsing') }}
      </Button>
      <Button v-else-if="loadFailed" class="my-4" @click="getHistoryList">
        {{ $t('common.retry') }}
      </Button>
      <Button v-else-if="!isLoading && !noMoreContent && historyList.length && !visibleHistory.length" class="my-4" @click="getHistoryList">
        {{ $t('video_card.load_more') }}
      </Button>

      <!-- no more content -->
      <Empty v-if="noMoreContent" class="py-4" :description="$t('common.no_more_content')" />

      <!-- loading -->
      <Transition name="fade">
        <loading
          v-if="isLoading && historyList.length !== 0 && !noMoreContent"
          m="-t-4"
        />
      </Transition>
    </main>

    <aside relative w="full md:40% lg:30% xl:25%" order="1 md:2 lg:2">
      <div pos="sticky top-120px" flex="~ col gap-4" justify-start my-10 w-full>
        <input
          v-model.lazy.trim="keyword"
          type="text"
          :placeholder="t('history.search_watch_history')"
          p="x-14px"
          lh-35px h-35px
          rounded="$bew-radius"
          bg="$bew-content-solid"
          shadow="$bew-shadow-1"
          outline-none
          w-full
          @keyup.enter="handleSearch"
        >
        <Button
          block
          style="
            --b-button-shadow: var(--bew-shadow-1);
          "
          :disabled="isUpdating"
          @click="handleClearAllWatchHistory"
        >
          <template #left>
            <div i-tabler:trash />
          </template>
          {{ $t('history.clear_all_watch_history') }}
        </Button>
        <Button
          v-if="!historyStatus"
          block
          style="
            --b-button-shadow: var(--bew-shadow-1);
          "
          :disabled="isUpdating"
          @click="handlePauseWatchHistory"
        >
          <template #left>
            <div i-ph:pause-circle-bold />
          </template>
          {{ $t('history.pause_watch_history') }}
        </Button>
        <Button
          v-else
          block
          style="
            --b-button-shadow: var(--bew-shadow-1);
          "
          :disabled="isUpdating"
          @click="handleTurnOnWatchHistory"
        >
          <template #left>
            <div i-ph:play-circle-bold />
          </template>
          {{ $t('history.turn_on_watch_history') }}
        </Button>
      </div>
    </aside>
  </div>
  <Empty v-else mt-6 :description="t('common.please_log_in_first')">
    <Button type="primary" @click="jumpToLoginPage()">
      {{ $t('common.login') }}
    </Button>
  </Empty>
</template>

<style lang="scss" scoped>
</style>
