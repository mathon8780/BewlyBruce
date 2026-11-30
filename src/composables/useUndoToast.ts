import { useI18n } from 'vue-i18n'
import { POSITION, useToast } from 'vue-toastification'

import UndoToast from '~/components/UndoToast.vue'

export function useUndoToast() {
  const { t } = useI18n()
  const toast = useToast()

  return (message: string, icon: string, undo: () => Promise<boolean>) => {
    toast.success({
      component: UndoToast,
      props: { message, icon, undo, undoLabel: t('common.undo'), closeLabel: t('common.close') },
    }, {
      position: POSITION.BOTTOM_RIGHT,
      toastClassName: 'bewly-undo-toast',
      bodyClassName: 'bewly-undo-toast-body',
      icon: false,
      closeButton: false,
      closeOnClick: false,
      draggable: false,
      timeout: 7000,
      pauseOnHover: false,
      pauseOnFocusLoss: false,
    })
  }
}
