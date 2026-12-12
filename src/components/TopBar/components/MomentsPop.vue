<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useI18n } from 'vue-i18n'

import Empty from '~/components/Empty.vue'
import Loading from '~/components/Loading.vue'
import Tooltip from '~/components/Tooltip.vue'
import { useAsyncTask } from '~/composables/useAsyncTask'
import { useListAction } from '~/composables/useListAction'
import { settings } from '~/logic'
import type { TopBarLiveMomentResult } from '~/models/moment/topBarLiveMoment'
import type { TopBarMomentResult } from '~/models/moment/topBarMoment'
import api from '~/utils/api'
import { isChargeExclusive } from '~/utils/chargeExclusive'
import { scrollToTop } from '~/utils/main'

import { usePopupPagination } from '../usePopupPagination'

type MomentType = 'video' | 'live' | 'article'
interface MomentTab {
  type: MomentType
  name: any
}
interface MomentCard {
  type: MomentType
  title: string
  author: string
  authorFace: string
  authorJumpUrl?: string
  pubTime?: string
  cover: string
  link: string
  rid?: number
  chargeExclusive?: boolean
}

const { t } = useI18n()

const moments = reactive<MomentCard[]>([])
const visibleMoments = computed(() => moments.map((moment, index) => ({ moment, index }))
  .filter(({ moment }) => !settings.value.blockChargeExclusive || !moment.chargeExclusive))
const addedWatchLaterList = reactive(new Set<number>())
const momentTabs = computed((): MomentTab[] => {
  return [
    {
      type: 'video',
      name: t('topbar.moments_dropdown.tabs.videos'),
    },
    {
      type: 'live',
      name: t('topbar.moments_dropdown.tabs.live'),
    },
    {
      type: 'article',
      name: t('topbar.moments_dropdown.tabs.articles'),
    },
  ]
})
const selectedMomentTab = ref<MomentTab>(momentTabs.value[0])
const { isLoading, loadFailed, run } = useAsyncTask()
const { run: runAction } = useListAction()
const retryUpdates = ref(false)
const noMoreContent = ref<boolean>(false) // when noMoreContent is true, the user can't scroll down to load more content
const livePage = ref<number>(1)
const momentsWrap = ref()
const momentUpdateBaseline = ref<string>('')
const momentOffset = ref<string>('')
const newMomentsCount = ref<number>(0)

watch(
  () => selectedMomentTab.value.type,
  (newVal, oldVal) => {
    if (newVal === oldVal)
      return

    if (momentsWrap.value)
      scrollToTop(momentsWrap.value)

    initData()
  },
  { immediate: true },
)

function onClickTab(tab: MomentTab) {
  // Prevent changing tab when loading, cuz it will cause a bug
  if (isLoading.value || tab.type === selectedMomentTab.value.type)
    return

  selectedMomentTab.value = tab
}

function initData() {
  moments.length = 0
  momentUpdateBaseline.value = ''
  momentOffset.value = ''
  newMomentsCount.value = 0
  livePage.value = 1
  noMoreContent.value = false

  getData()
}

function getData() {
  if (isLoading.value || noMoreContent.value)
    return
  retryUpdates.value = false
  if (selectedMomentTab.value.type === 'live')
    return getTopBarLiveMoments()
  return getTopBarMoments(false)
}

function checkIfHasNewMomentsThenUpdateMoments() {
  if (selectedMomentTab.value.type === 'live' || isLoading.value || !moments.length)
    return
  retryUpdates.value = true
  return getTopBarMoments(true)
}

function getTopBarMoments(updates: boolean) {
  const type = selectedMomentTab.value.type
  return run(
    () => api.moment.getTopBarMoments({
      type,
      update_baseline: momentUpdateBaseline.value || undefined,
      offset: updates ? undefined : momentOffset.value || undefined,
    }),
    (res: TopBarMomentResult) => {
      if (res.code !== 0)
        throw new Error(res.message)
      const { has_more, items, offset, update_baseline, update_num } = res.data
      const cards = (updates ? items.slice(0, update_num) : items).map(item => ({
        type,
        title: item.title,
        author: item.author.name,
        authorFace: item.author.face,
        authorJumpUrl: item.author.jump_url,
        pubTime: item.pub_time,
        cover: item.cover,
        link: item.jump_url,
        rid: item.rid,
        chargeExclusive: type === 'video' && isChargeExclusive(item),
      }))
      momentUpdateBaseline.value = update_baseline
      if (updates) {
        newMomentsCount.value = cards.length
        moments.unshift(...cards)
      }
      else {
        if (!moments.length)
          newMomentsCount.value = update_num
        noMoreContent.value = !has_more || !items.length || offset === momentOffset.value
        momentOffset.value = offset
        moments.push(...cards)
      }
    },
  )
}

function isNewMoment(index: number) {
  return index < newMomentsCount.value
}

function getTopBarLiveMoments() {
  const pageSize = 10
  return run(
    () => api.moment.getTopBarLiveMoments({ page: livePage.value, pagesize: pageSize }),
    (res: TopBarLiveMomentResult) => {
      if (res.code !== 0)
        throw new Error(res.message)
      const { list } = res.data
      noMoreContent.value = list.length < pageSize
      livePage.value++
      moments.push(...list.map(item => ({
        type: 'live' as const,
        title: item.title,
        author: item.uname,
        authorFace: item.face,
        cover: item.pic,
        link: item.link,
      })))
    },
  )
}

function toggleWatchLater(aid: number) {
  const remove = addedWatchLaterList.has(aid)
  void runAction(
    csrf => api.watchlater[remove ? 'removeFromWatchLater' : 'saveToWatchLater']({ aid, csrf }),
    () => {
      if (remove)
        addedWatchLaterList.delete(aid)
      else
        addedWatchLaterList.add(aid)
    },
    aid,
  )
}

defineExpose({
  checkIfHasNewMomentsThenUpdateMoments,
})

const canLoadMore = usePopupPagination(
  momentsWrap,
  () => !isLoading.value && !loadFailed.value && !noMoreContent.value && moments.length > 0,
  getData,
)
</script>

<template>
  <div
    ref="momentsWrap"
    style="backdrop-filter: var(--bew-filter-glass-1)"
    h="[calc(100vh-100px)]"
    max-h-500px
    important-overflow-y-overlay
    bg="$bew-elevated"
    w="380px"
    rounded="$bew-radius"
    pos="relative"
    shadow="[var(--bew-shadow-edge-glow-1),var(--bew-shadow-3)]"
    border="1 $bew-border-color"
  >
    <!-- top bar -->
    <header
      style="backdrop-filter: var(--bew-filter-glass-1)"
      flex="~ justify-between items-center"
      p="y-4 x-6"
      pos="sticky top-0 left-0"
      w="full"
      z="1"
      bg="$bew-elevated"
    >
      <div flex="~">
        <div
          v-for="tab in momentTabs"
          :key="tab.type"
          m="r-4"
          transition="all duration-300"
          class="tab"
          :class="tab.type === selectedMomentTab.type ? 'tab-selected' : ''"
          cursor="pointer"
          @click="onClickTab(tab)"
        >
          {{ tab.name }}
        </div>
      </div>
      <ALink href="https://t.bilibili.com/" type="topBar" flex="~ items-center">
        <span text="sm">{{ $t('common.view_all') }}</span>
      </ALink>
    </header>

    <!-- moments wrapper -->
    <main rounded="$bew-radius" overflow-hidden p="x-4">
      <!-- loading -->
      <Loading v-if="isLoading && visibleMoments.length === 0" h="full" flex="~" items="center" />

      <!-- empty -->
      <Empty
        v-if="!isLoading && !loadFailed && !canLoadMore && visibleMoments.length === 0"
        pos="absolute top-0 left-0"
        bg="$bew-content"
        z="0"
        w="full"
        h="full"
        flex="~ items-center"
        rounded="$bew-radius-half"
      />

      <!-- moments -->
      <TransitionGroup name="list">
        <ALink
          v-for="{ moment, index } in visibleMoments"
          :key="index"
          :href="moment.link"
          type="topBar"
          flex="~ justify-between"
          m="b-2"
          p="2"
          rounded="$bew-radius"
          hover:bg="$bew-fill-2"
          duration-300
          pos="relative"
        >
          <!-- new moment dot -->
          <div
            v-if="isNewMoment(index)"
            rounded="full"
            w="8px"
            h="8px"
            m="-2"
            bg="$bew-theme-color"
            pos="absolute -top-12px -left-12px"
            style="box-shadow: 0 0 4px var(--bew-theme-color)"
          />
          <ALink
            :href="moment.authorJumpUrl"
            type="topBar"
            rounded="1/2"
            w="40px"
            h="40px"
            m="r-4"
            bg="$bew-skeleton"
            shrink-0
          >
            <img :src="`${moment.authorFace}@50w_50h_1c`" rounded="1/2" w="40px" h="40px">
          </ALink>

          <div flex="~" justify="between" w="full">
            <div>
              <!-- <span v-if="selectedTab !== 1">{{ `${moment.name} ${t('topbar.moments_dropdown.uploaded')}` }}</span> -->
              <!-- <span v-else>{{ `${moment.name} ${t('topbar.moments_dropdown.now_streaming')}` }}</span> -->

              <ALink :href="moment.authorJumpUrl" type="topBar" font-bold>
                {{ moment.author }}
              </ALink>
              <div overflow-hidden text-ellipsis break-anywhere>
                {{ moment.title }}
              </div>
              <div text="$bew-text-2 sm" m="y-2">
                <!-- publish time -->
                <div v-if="selectedMomentTab.type !== 'live'">
                  {{ moment.pubTime }}
                </div>

                <!-- Live -->
                <div v-else text="$bew-theme-color" font="bold" flex="~" items="center">
                  <div i-fluent:live-24-filled m="r-2" />
                  {{ $t('topbar.moments_dropdown.live_status') }}
                </div>
              </div>
            </div>
            <div
              class="group"
              relative
              flex="~ items-center justify-center"
              w="82px"
              h="46px"
              m="l-4"
              shrink-0
              rounded="$bew-radius-half"
              bg="$bew-skeleton"
            >
              <img :src="`${moment.cover}@128w_72h_1c`" w="82px" h="46px" rounded="$bew-radius-half">
              <VideoListModeration v-if="moment.type === 'video' && moment.rid" :video-id="moment.rid" compact />
              <div
                v-if="moment.type === 'video' && moment.rid"
                opacity-0
                group-hover:opacity-100
                pos="absolute"
                duration-300
                bg="black opacity-60"
                rounded="$bew-radius-half"
                p-1
                z-1
                color-white
                @click.prevent.stop="toggleWatchLater(moment.rid)"
              >
                <Tooltip
                  v-if="!addedWatchLaterList.has(moment.rid)"
                  :content="$t('common.save_to_watch_later')"
                  placement="bottom"
                  type="dark"
                >
                  <div i-mingcute:carplay-line />
                </Tooltip>
                <Tooltip v-else :content="$t('common.added')" placement="bottom" type="dark">
                  <Icon icon="line-md:confirm" />
                </Tooltip>
              </div>
            </div>
          </div>
        </ALink>
      </TransitionGroup>

      <Button v-if="canLoadMore" @click="getData">
        {{ $t('video_card.load_more') }}
      </Button>
      <!-- loading -->
      <Button v-if="loadFailed" @click="retryUpdates ? checkIfHasNewMomentsThenUpdateMoments() : getData()">
        {{ $t('common.retry') }}
      </Button>
      <Transition name="fade">
        <Loading v-if="isLoading && visibleMoments.length !== 0" m="-t-4" />
      </Transition>
    </main>
  </div>
</template>

<style lang="scss" scoped>
.tab {
  --uno: "relative text-$bew-text-2";

  &::after {
    --uno: "absolute bottom-0 left-0 w-full h-12px bg-$bew-theme-color opacity-0 transform scale-x-0 -z-1";
    --uno: "transition-all duration-300";
    content: "";
  }
}

.tab-selected {
  --uno: "font-bold text-$bew-text-1";

  &::after {
    --uno: "scale-x-80 opacity-40";
  }
}
</style>
