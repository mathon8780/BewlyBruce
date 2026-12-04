import { useI18n } from 'vue-i18n'

import { useNotification } from '~/composables/useNotification'
import { updateBlockedUploader } from '~/logic/blockedUploaders'
import { normalizeUploaderMid } from '~/utils/blockedUploaders'

export function useBlockUploader() {
  const { t } = useI18n()
  const notify = useNotification()

  return async (mid: unknown, name = '', avatar?: string) => {
    const id = normalizeUploaderMid(mid)
    if (!id)
      return
    const detail = name || `UID ${id}`
    try {
      const result = await updateBlockedUploader({ mid: id, name, avatar })
      if (result.status === 'blocked') {
        notify.success(t('video_card.uploader_blocked'), {
          detail,
          icon: 'i-mingcute:user-x-line',
          undo: {
            title: t('video_card.uploader_restored'),
            async run() {
              const outcome = await updateBlockedUploader({ mid: id, name: null, expectedOperationId: result.operationId })
              if (outcome.status === 'already-unblocked')
                return { title: t('video_card.uploader_already_unblocked'), tone: 'success' }
              if (outcome.status === 'changed')
                return { title: t('video_card.uploader_block_changed'), tone: 'warning' }
            },
          },
        })
      }
    }
    catch (cause) {
      notify.error(t('common.operation_failed'), { detail, cause })
    }
  }
}
