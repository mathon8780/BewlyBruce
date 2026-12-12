import { useI18n } from 'vue-i18n'

import { useNotification } from '~/composables/useNotification'
import { getCSRF } from '~/utils/main'

interface ActionResult {
  code: number
  message?: string
}

export function requireActionSuccess(result: ActionResult | undefined) {
  if (result?.code !== 0)
    throw new Error(result?.message || 'List action failed')
}

// 整页操作默认串行，弹窗按条目防重，互不阻塞。
export function useListAction() {
  const { t } = useI18n()
  const notify = useNotification()
  const pending = new Set<string | number>()
  const isUpdating = ref(false)
  let alive = true
  onScopeDispose(() => {
    alive = false
  })

  async function run(
    request: (csrf: string) => Promise<ActionResult>,
    apply: () => void | Promise<void>,
    key: string | number = 'list',
    detail?: string,
  ) {
    if (!alive || pending.has(key))
      return
    pending.add(key)
    isUpdating.value = true
    try {
      const csrf = getCSRF()
      if (!csrf)
        throw new Error('Missing CSRF token')
      requireActionSuccess(await request(csrf))
      if (alive && getCSRF() === csrf)
        await apply()
    }
    catch (cause) {
      if (alive)
        notify.error(t('common.operation_failed'), { detail, cause })
    }
    finally {
      pending.delete(key)
      isUpdating.value = pending.size > 0
    }
  }

  return { run, isUpdating }
}
