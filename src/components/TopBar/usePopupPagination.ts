import { useEventListener } from '@vueuse/core'
import type { Ref } from 'vue'

export function usePopupPagination(
  viewport: Ref<HTMLElement | undefined>,
  canLoad: () => boolean,
  load: () => void,
) {
  const available = computed(canLoad)
  useEventListener(viewport, 'scroll', () => {
    const el = viewport.value
    if (el && available.value && el.scrollTop + el.clientHeight >= el.scrollHeight - 20)
      load()
  })
  return available
}
