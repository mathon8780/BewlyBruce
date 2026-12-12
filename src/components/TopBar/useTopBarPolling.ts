import { onMounted, onScopeDispose } from 'vue'

import { getUserID } from '~/utils/main'

export function useTopBarPolling(refresh: () => Promise<void>, interval: () => number) {
  let disposed = false
  let refreshing = false
  let lastRefresh = Number.NEGATIVE_INFINITY
  let account = ''
  let timer: ReturnType<typeof setTimeout> | undefined

  const isAlive = () => !disposed
  const isActive = () => isAlive() && !document.hidden

  function schedule() {
    clearTimeout(timer)
    if (!isActive() || refreshing)
      return
    const delay = account === getUserID() ? interval() - (Date.now() - lastRefresh) : 0
    timer = setTimeout(update, Math.max(0, delay))
  }

  async function update() {
    if (!isActive() || refreshing)
      return
    refreshing = true
    account = getUserID()
    lastRefresh = Date.now()
    try {
      await refresh()
    }
    catch (error) {
      console.error(error)
    }
    finally {
      refreshing = false
      if (document.hidden)
        lastRefresh = Number.NEGATIVE_INFINITY
      schedule()
    }
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', schedule)
    void update()
  })

  onScopeDispose(() => {
    disposed = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', schedule)
  })

  return { isActive, isAlive }
}
