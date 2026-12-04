import { useI18n } from 'vue-i18n'
import { POSITION, useToast } from 'vue-toastification'

import type { NotificationUndo } from '~/components/NotificationToast.vue'
import NotificationToast from '~/components/NotificationToast.vue'

const notificationIcons = {
  success: 'i-mingcute:check-circle-line',
  warning: 'i-mingcute:warning-line',
  error: 'i-mingcute:close-circle-line',
}

type NotificationKind = keyof typeof notificationIcons

interface NotificationOptions {
  detail?: string
  icon?: string
  undo?: NotificationUndo
  cause?: unknown
}

export function useNotification() {
  const { t } = useI18n()
  const toast = useToast()

  function show(kind: NotificationKind, title: string, { detail, icon = notificationIcons[kind], undo, cause }: NotificationOptions = {}) {
    if (cause !== undefined)
      console.error(title, cause)
    toast[kind]({
      component: NotificationToast,
      props: {
        title,
        detail,
        icon,
        undo,
        undoLabel: t('common.undo'),
        undoPendingLabel: t('common.undo_pending'),
        undoFailedLabel: t('common.undo_failed'),
        closeLabel: t('common.close'),
      },
    }, {
      position: POSITION.BOTTOM_RIGHT,
      toastClassName: 'bewly-notification',
      bodyClassName: 'bewly-notification-body',
      icon: false,
      closeButton: false,
      closeOnClick: false,
      draggable: false,
      timeout: false,
      accessibility: { toastRole: kind === 'success' ? 'status' : 'alert' },
    })
  }

  return {
    success: (title: string, options?: NotificationOptions) => show('success', title, options),
    warning: (title: string, options?: NotificationOptions) => show('warning', title, options),
    error: (title: string, options?: NotificationOptions) => show('error', title, options),
  }
}
