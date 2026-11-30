import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'

import { useUndoToast } from '~/composables/useUndoToast'
import { updateBlockedUploader } from '~/logic/blockedUploaders'
import { normalizeUploaderMid } from '~/utils/blockedUploaders'

export function useBlockUploader() {
  const { t } = useI18n()
  const toast = useToast()
  const showUndo = useUndoToast()

  return async (mid: unknown, name = '', avatar?: string) => {
    const id = normalizeUploaderMid(mid)
    if (!id)
      return
    try {
      if (await updateBlockedUploader(id, name, avatar)) {
        showUndo(t('video_card.uploader_blocked', { name: name || `UID ${id}` }), 'i-mingcute:user-x-line', async () => {
          try {
            await updateBlockedUploader(id, null)
            return true
          }
          catch {
            toast.error(t('common.operation_failed'))
            return false
          }
        })
      }
    }
    catch {
      toast.error(t('common.operation_failed'))
    }
  }
}
