import api from '~/utils/api'
import { getUserID } from '~/utils/main'

import { updateInterval } from './notify'
import type { UserInfo } from './types'
import { useTopBarPolling } from './useTopBarPolling'

export function useTopBarData() {
  const userInfo = shallowRef<UserInfo>({} as UserInfo)
  const isLogin = ref<boolean | null>(null)
  const unReadMessageCount = ref(0)
  const newMomentsCount = ref(0)
  let account = getUserID()
  let counts = createCounts()
  const { isActive, isAlive } = useTopBarPolling(refresh, () => isLogin.value === null ? 10_000 : updateInterval)

  function createCounts() {
    return { messages: 0, direct: 0, unreadLoading: false, momentsLoading: false }
  }

  function clearAccount() {
    userInfo.value = {} as UserInfo
    isLogin.value = null
    counts = createCounts()
    unReadMessageCount.value = 0
    newMomentsCount.value = 0
  }

  async function refresh() {
    const mid = getUserID()
    if (account !== mid) {
      account = mid
      clearAccount()
    }
    const res = await api.user.getUserInfo()
    if (!isActive() || mid !== getUserID())
      return
    if (res.code === -101 || res.data?.isLogin === false) {
      clearAccount()
      isLogin.value = false
      return
    }
    if (res.code !== 0 || !res.data)
      return
    if (userInfo.value.mid !== res.data.mid)
      clearAccount()
    const firstLogin = !isLogin.value
    userInfo.value = res.data
    isLogin.value = true
    // 消息页首次加载会自动清除未读标记。
    await Promise.all([
      firstLogin && location.hostname === 'message.bilibili.com' ? undefined : getUnreadMessageCount(),
      getTopBarNewMomentsCount(),
    ])
  }

  async function getUnreadMessageCount() {
    const current = counts
    if (!isActive() || !isLogin.value || current.unreadLoading)
      return

    current.unreadLoading = true
    try {
      const [messages, dm] = await Promise.allSettled([api.notification.getUnreadMsg(), api.notification.getUnreadDm()])
      if (!isActive() || current !== counts || account !== getUserID())
        return
      if (messages.status === 'fulfilled' && messages.value.code === 0 && messages.value.data) {
        let total = 0
        for (const [key, value] of Object.entries(messages.value.data)) {
          if (key !== 'up' && key !== 'recv_reply' && key !== 'recv_like' && typeof value === 'number')
            total += value
        }
        current.messages = total
      }
      if (dm.status === 'fulfilled' && dm.value.code === 0 && dm.value.data)
        current.direct = typeof dm.value.data.follow_unread === 'number' ? dm.value.data.follow_unread : 0
      unReadMessageCount.value = current.messages + current.direct
    }
    catch (error) {
      console.error(error)
    }
    finally {
      current.unreadLoading = false
    }
  }

  async function getTopBarNewMomentsCount() {
    const current = counts
    if (!isActive() || !isLogin.value || current.momentsLoading)
      return

    current.momentsLoading = true
    try {
      const res = await api.moment.getTopBarNewMomentsCount()
      const count = res.data?.update_info?.item?.count
      if (isActive() && current === counts && account === getUserID() && res.code === 0 && typeof count === 'number')
        newMomentsCount.value = count
    }
    catch (error) {
      console.error(error)
    }
    finally {
      current.momentsLoading = false
    }
  }

  return {
    userInfo,
    isLogin,
    isAlive,
    unReadMessageCount,
    newMomentsCount,
    getUnreadMessageCount,
    getTopBarNewMomentsCount,
  }
}
