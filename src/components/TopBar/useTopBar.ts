import { useDelayedHover } from '~/composables/useDelayedHover'
import { settings } from '~/logic'
import { isHomePage } from '~/utils/main'

import { useTopBarData } from './useTopBarData'
import { useTopBarLayout } from './useTopBarLayout'

export function useTopBar(variant: 'modern' | 'classic') {
  const classic = variant === 'classic'
  const data = useTopBarData()
  const headerTarget = ref<HTMLElement | null>(null)
  const layout = useTopBarLayout(headerTarget, data.isAlive)
  const { popupVisible, closeAllTopBarPopup } = layout
  const momentsPopRef = ref<{ checkIfHasNewMomentsThenUpdateMoments: () => void }>()
  const mid = computed(() => data.userInfo.value?.mid)

  const isTopBarFixed = computed(() =>
    (isHomePage() && (!classic || settings.value.useOriginalBilibiliHomepage))
    || /^https?:\/\/(?:www\.)?bilibili\.com\/(?:list\/|bangumi\/play\/|read\/home|v|anime|guochuang|tv|movie|mooc)/.test(location.href)
    || location.hostname === 't.bilibili.com'
    || (!classic && location.hostname === 'account.bilibili.com' && location.pathname.startsWith('/big')),
  )

  function hover(key: keyof typeof popupVisible) {
    const shortDelay = !classic && key === 'channels'
    const close = () => {
      popupVisible[key] = false
    }
    return useDelayedHover({
      enterDelay: shortDelay ? 100 : classic ? 300 : 320,
      leaveDelay: shortDelay ? 120 : classic ? 300 : 320,
      beforeEnter: () => closeAllTopBarPopup(classic && key === 'more' ? undefined : key),
      enter: () => {
        popupVisible[key] = true
        if (classic && key === 'moments')
          momentsPopRef.value?.checkIfHasNewMomentsThenUpdateMoments()
      },
      beforeLeave: classic && key === 'userPanel' ? close : undefined,
      leave: close,
    })
  }

  const topBarItemElements = {
    channels: hover('channels'),
    userPanel: hover('userPanel'),
    notifications: hover('notifications'),
    moments: hover('moments'),
    favorites: hover('favorites'),
    history: hover('history'),
    watchLater: hover('watchLater'),
    upload: hover('upload'),
    more: hover('more'),
  }

  watch(mid, (_, previous) => {
    if (previous)
      closeAllTopBarPopup()
  })
  watch(() => popupVisible.notifications, (visible) => {
    if (!visible)
      void data.getUnreadMessageCount()
  })
  watch(() => popupVisible.moments, (visible) => {
    if (!visible)
      void data.getTopBarNewMomentsCount()
  })

  return { ...data, ...layout, headerTarget, mid, isTopBarFixed, topBarItemElements, momentsPopRef }
}
