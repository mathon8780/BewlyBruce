<script setup lang="ts">
import { onKeyStroke } from '@vueuse/core'

import { useBewlyApp } from '~/composables/useAppProvider'
import { useModalFocus } from '~/composables/useModalFocus'
import { settings } from '~/logic'

const props = defineProps<{
  url: string
}>()
const emit = defineEmits<{ (e: 'close'): void }>()
const { mainAppRef } = useBewlyApp()
const show = ref(false)
const windowRef = ref<HTMLElement>()
useModalFocus(windowRef, { escapeDeactivates: false })
const iframeRef = ref<HTMLIFrameElement>()
const showIframe = ref(false)
const currentUrl = computed(() => props.url || 'https://message.bilibili.com/')
const isEscPressed = ref(false)
let escPressedTimer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  show.value = true
})
onBeforeUnmount(() => clearTimeout(escPressedTimer))

function handleClose() {
  clearTimeout(escPressedTimer)
  show.value = false
}

function handleOpenInNewTab() {
  let url = currentUrl.value
  try {
    url = iframeRef.value?.contentWindow?.location.href || url
  }
  catch {
    // 跨域时沿用打开浮窗时的通知地址。
  }
  window.open(url, '_blank')
  handleClose()
}

onKeyStroke('Escape', (event) => {
  if (!show.value)
    return
  event.preventDefault()
  if (settings.value.closeDrawerWithoutPressingEscAgain || isEscPressed.value) {
    handleClose()
    return
  }
  isEscPressed.value = true
  escPressedTimer = setTimeout(() => {
    isEscPressed.value = false
  }, 1300)
})
</script>

<template>
  <Teleport :to="mainAppRef">
    <div
      :style="{ pointerEvents: show ? 'auto' : 'none' }"
      pos="fixed inset-0" flex justify-end of-clip p-12px
      z-999999
    >
      <!-- Mask -->
      <Transition name="notifications-mask">
        <div
          v-if="show"
          pos="absolute inset-0" bg="black opacity-40"
          @click="handleClose"
        />
      </Transition>

      <Transition name="notifications-window" @after-leave="emit('close')">
        <div
          v-show="show"
          ref="windowRef"
          role="dialog"
          aria-modal="true"
          :aria-label="$t('topbar.notifications')"
          tabindex="-1"
          class="notifications-window"
          pos="relative" flex="~ col" of-hidden bg="$bew-elevated-solid"
          rounded="$bew-radius" border="1 $bew-border-color"
          w-full max-w-896px
        >
          <div
            flex="~ wrap shrink-0 items-center justify-between gap-2"
            min-h="$bew-top-bar-height" px-4 py-2 border="b $bew-border-color"
          >
            <h3 text="xl" fw-bold>
              {{ $t('topbar.notifications') }}
            </h3>
            <div flex="~ wrap items-center gap-2">
              <Button
                style="
                  --b-button-color: var(--bew-elevated-solid);
                  --b-button-color-hover: var(--bew-elevated-solid-hover);
                "
                shadow="!$bew-shadow-1"
                @click="handleOpenInNewTab"
              >
                <template #left>
                  <i i-mingcute:external-link-line />
                </template>
                {{ $t('iframe_drawer.open_in_new_tab') }}
              </Button>
              <Button
                v-if="!isEscPressed"
                style="
                  --b-button-color: var(--bew-elevated-solid);
                  --b-button-color-hover: var(--bew-elevated-solid-hover);
                "
                shadow="!$bew-shadow-1"
                @click="handleClose"
              >
                <template #left>
                  <i i-mingcute:close-line />
                </template>
                {{ $t('iframe_drawer.close') }}
                <kbd>Esc</kbd>
              </Button>
              <Button
                v-else
                type="error"
                shadow="!$bew-shadow-1"
                @click="handleClose"
              >
                <template #left>
                  <i i-mingcute:close-line />
                </template>
                {{ $t('iframe_drawer.press_esc_again_to_close') }}
                <kbd>Esc</kbd>
              </Button>
            </div>
          </div>

          <div pos="relative" flex-1 min-h-0 of-hidden>
            <Transition name="fade">
              <Loading v-if="!showIframe" pos="absolute inset-0" w-full h-full />
            </Transition>
            <Transition name="fade">
              <iframe
                v-show="showIframe"
                ref="iframeRef"
                :src="currentUrl"
                :title="$t('topbar.notifications')"
                pos="absolute inset-0" w-full h-full border-0
                @load="showIframe = true"
              />
            </Transition>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
.notifications-window {
  box-shadow: var(--bew-shadow-4), var(--bew-shadow-edge-glow-2);
  transform-origin: right center;
}

.notifications-window-enter-active,
.notifications-mask-enter-active {
  transition-duration: 280ms;
  transition-timing-function: cubic-bezier(0.42, 0, 0.2, 1);
}

.notifications-window-leave-active,
.notifications-mask-leave-active {
  transition-duration: 200ms;
  transition-timing-function: cubic-bezier(0.4, 0, 0.65, 1);
}

.notifications-window-enter-active,
.notifications-window-leave-active {
  transition-property: opacity, transform;
}

.notifications-mask-enter-active,
.notifications-mask-leave-active {
  transition-property: opacity;
}

.notifications-window-enter-from,
.notifications-window-leave-to {
  opacity: 0;
  transform: translateX(10px) scale(0.99);
}

.notifications-mask-enter-from,
.notifications-mask-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .notifications-window-enter-active,
  .notifications-window-leave-active,
  .notifications-mask-enter-active,
  .notifications-mask-leave-active {
    transition: none;
  }
}
</style>
