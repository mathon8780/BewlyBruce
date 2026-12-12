import { onKeyStroke, useMouseInElement } from '@vueuse/core'
import type { Ref } from 'vue'

import { useBewlyApp } from '~/composables/useAppProvider'
import { OVERLAY_SCROLL_BAR_SCROLL, TOP_BAR_VISIBILITY_CHANGE } from '~/constants/globalEvents'
import { AppPage } from '~/enums/appEnums'
import { settings } from '~/logic'
import { isHomePage } from '~/utils/main'
import emitter from '~/utils/mitt'

export function useTopBarLayout(headerTarget: Ref<HTMLElement | null>, isAlive: () => boolean) {
  const { activatedPage, scrollbarRef, reachTop } = useBewlyApp()
  const { isOutside } = useMouseInElement(headerTarget)
  const hideTopBar = ref(false)
  let previous = 0
  const isSearchPage = location.hostname === 'search.bilibili.com'

  const showSearchBar = computed((): boolean => {
    if (isHomePage()) {
      if (settings.value.useOriginalBilibiliHomepage)
        return true
      if (activatedPage.value === AppPage.Search)
        return false
      if (settings.value.useSearchPageModeOnHomePage && activatedPage.value === AppPage.Home && reachTop.value)
        return false
    }
    else {
      if (isSearchPage)
        return false
    }
    return true
  })

  const showTopBar = computed((): boolean => {
    if (
      // Creative center page
      /https?:\/\/member.bilibili.com\/platform.*/.test(location.href)
      // https://github.com/BewlyBewly/BewlyBewly/issues/1276
      || /https?:\/\/(?:www\.)?bilibili\.com\/read\/(?:preview|pcpreview).*/.test(location.href)
    ) {
      return false
    }
    return settings.value.showTopBar
  })

  const popupVisible = reactive({
    channels: false,
    userPanel: false,
    notifications: false,
    moments: false,
    favorites: false,
    history: false,
    watchLater: false,
    upload: false,
    more: false,
  })

  function closeAllTopBarPopup(exceptionKey?: keyof typeof popupVisible) {
    Object.keys(popupVisible).forEach((key) => {
      if (key !== exceptionKey)
        popupVisible[key as keyof typeof popupVisible] = false
    })
  }

  watch(activatedPage, () => {
    toggleTopBarVisible(true)
  })

  watch(() => settings.value.autoHideTopBar, (enabled) => {
    if (!enabled)
      toggleTopBarVisible(true)
  })

  onMounted(() => {
    nextTick(() => {
      if (!isAlive())
        return
      toggleTopBarVisible(true)
      if (isHomePage() && !settings.value.useOriginalBilibiliHomepage) {
        emitter.on(OVERLAY_SCROLL_BAR_SCROLL, handleScroll)
      }
      else {
        window.addEventListener('scroll', handleScroll)
      }
    })
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
    emitter.off(OVERLAY_SCROLL_BAR_SCROLL, handleScroll)
  })

  function handleScroll() {
    const top = isHomePage() && !settings.value.useOriginalBilibiliHomepage
      ? scrollbarRef.value?.osInstance()?.elements().viewport.scrollTop
      : document.documentElement.scrollTop
    if (top == null)
      return
    if (top === 0)
      toggleTopBarVisible(true)
    else if (settings.value.autoHideTopBar && isOutside.value && top !== previous)
      toggleTopBarVisible(top < previous)
    previous = top
  }

  onKeyStroke('/', () => {
    toggleTopBarVisible(true)
  })

  function toggleTopBarVisible(visible: boolean) {
    hideTopBar.value = !visible
    emitter.emit(TOP_BAR_VISIBILITY_CHANGE, visible)
  }

  return { reachTop, hideTopBar, showSearchBar, showTopBar, popupVisible, closeAllTopBarPopup, toggleTopBarVisible, handleScroll }
}
