<script lang="ts">
import { useResizeObserver, useTimeoutFn } from '@vueuse/core'

export interface NotificationUndo {
  title: string
  run: () => Promise<{ title: string, tone: 'success' | 'warning' } | void>
}
</script>

<script setup lang="ts">
const props = defineProps<{
  title: string
  detail?: string
  icon: string
  undoLabel: string
  undoPendingLabel: string
  undoFailedLabel: string
  closeLabel: string
  undo?: NotificationUndo
}>()
const emit = defineEmits<{ (event: 'close-toast'): void }>()
const dwellTime = 5000
const progressDuration = `${dwellTime}ms`
const pending = ref(false)
const result = shallowRef<{ title: string, tone: 'success' | 'warning' | 'error' }>()
const progressKey = ref(0)
let closing = false
const canUndo = computed(() => !!props.undo && (!result.value || result.value.tone === 'error'))
const resultIcon = computed(() => {
  switch (result.value?.tone) {
    case 'success': return 'i-mingcute:check-line'
    case 'warning': return 'i-mingcute:warning-line'
    case 'error': return 'i-mingcute:close-circle-line'
    default: return props.icon
  }
})
const detailViewport = ref<HTMLElement>()
const detailText = ref<HTMLElement>()
const overflow = ref(0)
const detailStyle = computed(() => overflow.value > 0
  ? { '--notice-scroll-offset': `${-overflow.value}px` }
  : undefined)

const { start, stop } = useTimeoutFn(dismiss, dwellTime, { immediate: false })

function measureDetail() {
  const width = detailViewport.value?.clientWidth
  const difference = width && detailText.value ? detailText.value.scrollWidth - width : 0
  overflow.value = difference > 1 ? difference : 0
}

onMounted(() => {
  measureDetail()
  start()
})
onBeforeUnmount(() => {
  closing = true
})
useResizeObserver([detailViewport, detailText], measureDetail)

function dismiss() {
  closing = true
  stop()
  emit('close-toast')
}

async function handleUndo() {
  const undo = props.undo
  if (!undo || !canUndo.value || pending.value || closing)
    return
  pending.value = true
  stop()
  try {
    result.value = await undo.run() ?? { title: undo.title, tone: 'success' }
  }
  catch (error) {
    console.error('Failed to undo notification action', error)
    result.value = { title: props.undoFailedLabel, tone: 'error' }
  }
  finally {
    pending.value = false
    if (!closing) {
      progressKey.value++
      start()
    }
  }
}
</script>

<template>
  <div class="notification-content" :data-tone="pending ? undefined : result?.tone">
    <span class="notice-icon" aria-hidden="true">
      <i v-if="pending" i-mingcute:loading-line class="notice-spinner" />
      <i v-else :class="resultIcon" />
    </span>
    <div class="notice-message">
      <p class="notice-title">
        {{ pending ? undoPendingLabel : result?.title ?? title }}
      </p>
      <p
        v-if="detail"
        ref="detailViewport"
        class="notice-detail"
        :data-overflow="overflow > 0 ? '' : undefined"
        :tabindex="overflow > 0 ? 0 : undefined"
        :style="detailStyle"
      >
        <span ref="detailText" class="notice-detail-text">{{ detail }}</span>
      </p>
    </div>
    <button v-if="canUndo" type="button" class="notice-undo" :disabled="pending" @click.stop="handleUndo">
      {{ undoLabel }}
    </button>
    <button type="button" class="notice-close" :aria-label="closeLabel" @click.stop="dismiss">
      <i i-mingcute:close-line aria-hidden="true" />
    </button>
    <div class="notice-progress" aria-hidden="true">
      <div :key="progressKey" class="notice-progress-fill" :class="{ 'notice-progress-paused': pending }" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
:global(.Vue-Toastification__toast.bewly-notification) {
  --bew-notification-enter-duration: 280ms;
  --bew-notification-leave-duration: 230ms;
  --bew-notification-restored-duration: 190ms;
  --bew-notification-move-duration: 140ms;
  --bew-notification-progress-height: 2px;
  --bew-notification-progress-inset: 12px;
  --bew-notification-progress-offset: 4px;
  --bew-notification-accent: var(--bew-theme-color);
  width: min(22rem, calc(100vw - 2rem));
  min-width: 0;
  min-height: 64px;
  align-items: center;
  padding: 12px 10px 14px;
  border: 1px solid var(--bew-border-color);
  border-radius: var(--bew-radius);
  background: var(--bew-elevated-solid);
  color: var(--bew-text-1);
  box-shadow: var(--bew-shadow-edge-glow-1), var(--bew-shadow-2);
  font-family: inherit;
}

@supports (backdrop-filter: blur(1px)) {
  :global(.Vue-Toastification__toast.bewly-notification) {
    background: color-mix(in oklab, var(--bew-elevated) 60%, var(--bew-elevated-solid));
    backdrop-filter: var(--bew-filter-glass-1);
  }
}

:global(.Vue-Toastification__toast--warning.bewly-notification) {
  --bew-notification-accent: var(--bew-warning-color);
}

:global(.Vue-Toastification__toast--error.bewly-notification) {
  --bew-notification-accent: var(--bew-error-color);
}

.notice-progress {
  position: absolute;
  inset: auto var(--bew-notification-progress-inset) var(--bew-notification-progress-offset);
  height: var(--bew-notification-progress-height);
  overflow: hidden;
  border-radius: 999px;
  background: var(--bew-fill-2);
  pointer-events: none;
}

.notice-progress-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--bew-notification-accent);
  transform-origin: left;
  animation: notification-progress v-bind(progressDuration) linear both;

  &.notice-progress-paused {
    animation-play-state: paused;
  }
}

@keyframes notification-progress {
  to {
    transform: scaleX(0);
  }
}

:global(.bewly-notification.Vue-Toastification__fade-enter-active.bottom-right) {
  animation: notification-enter var(--bew-notification-enter-duration) cubic-bezier(0.2, 0.74, 0.22, 1) both;
}

:global(.bewly-notification.Vue-Toastification__fade-leave-active.bottom-right:not(.disable-transition)) {
  animation: notification-leave var(--bew-notification-leave-duration) ease-in both;
}

:global(
    .bewly-notification.Vue-Toastification__fade-leave-active.bottom-right:not(.disable-transition):has(
        .notification-content[data-tone="success"]
      )
  ) {
  animation: notification-restored-leave var(--bew-notification-restored-duration) ease-in both;
}

:global(.bewly-notification.Vue-Toastification__fade-move) {
  transition: transform var(--bew-notification-move-duration) ease-out;
}

@keyframes notification-enter {
  from {
    opacity: 0;
    filter: blur(8px);
    transform: translateY(7px) scale(0.98);
  }

  to {
    opacity: 1;
    filter: blur(0);
    transform: none;
  }
}

@keyframes notification-leave {
  to {
    opacity: 0;
    filter: blur(5px);
    transform: translateY(4px);
  }
}

@keyframes notification-restored-leave {
  to {
    opacity: 0;
    transform: translateY(-5px) scale(0.98);
  }
}

:global(.Vue-Toastification__toast-component-body.bewly-notification-body) {
  flex: 1;
  min-width: 0;
}

.notification-content {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-auto-flow: column;
  grid-auto-columns: auto;
  align-items: center;
  gap: 9px;
  line-height: 1.4;

  &[data-tone="warning"] {
    --bew-notification-accent: var(--bew-warning-color);
  }

  &[data-tone="error"] {
    --bew-notification-accent: var(--bew-error-color);
  }
}

.notice-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--bew-radius-half);
  background: color-mix(in oklab, var(--bew-notification-accent), transparent 90%);
  color: var(--bew-notification-accent);
  font-size: 18px;
}

.notice-spinner {
  animation: notice-spin 800ms linear infinite;
}

@keyframes notice-spin {
  to {
    transform: rotate(360deg);
  }
}

.notice-message {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.notice-title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  overflow-wrap: anywhere;
  font-size: 14px;
  font-weight: 700;

  &:only-child {
    -webkit-line-clamp: 2;
  }
}

.notice-detail {
  overflow: hidden;
  color: var(--bew-text-2);
  font-size: 12px;
  font-weight: 540;
  white-space: nowrap;

  &[data-overflow] {
    mask-image: linear-gradient(to right, #000 calc(100% - 14px), transparent);
  }

  &:focus-visible {
    outline: 2px solid var(--bew-theme-color);
    outline-offset: 2px;
  }
}

.notice-detail-text {
  display: block;
  width: max-content;
}

:global(.bewly-notification:is(:hover, :focus-within) .notice-detail[data-overflow]) {
  mask-image: none;
}

:global(.bewly-notification:is(:hover, :focus-within) .notice-detail[data-overflow] .notice-detail-text) {
  animation: notification-name-scroll 2.4s ease-in-out infinite alternate;
}

@keyframes notification-name-scroll {
  0%,
  12% {
    transform: translateX(0);
  }

  88%,
  100% {
    transform: translateX(var(--notice-scroll-offset));
  }
}

.notice-undo,
.notice-close {
  border-radius: var(--bew-radius-half);
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--bew-theme-color);
    outline-offset: 2px;
  }
}

.notice-undo {
  --undo-tint: color-mix(in oklab, var(--bew-notification-accent), transparent 87%);
  padding: 6px 9px;
  background: linear-gradient(var(--undo-tint), var(--undo-tint)), var(--bew-fill-1);
  color: color-mix(in oklab, var(--bew-notification-accent), var(--bew-text-1) 45%);
  white-space: nowrap;
  font-size: 13px;

  &:hover {
    background-color: var(--bew-fill-2);
  }

  &:disabled {
    cursor: default;
    opacity: 0.55;
  }
}

.notice-close {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  color: var(--bew-text-2);
  font-size: 17px;

  &:hover {
    background: var(--bew-fill-2);
  }
}

@media (prefers-reduced-motion: reduce) {
  :global(.Vue-Toastification__toast.bewly-notification) {
    --bew-notification-enter-duration: 0.01ms;
    --bew-notification-leave-duration: 0.01ms;
    --bew-notification-move-duration: 0.01ms;
    --bew-notification-restored-duration: 0.01ms;
  }

  .notice-spinner {
    animation: none;
  }

  :global(.bewly-notification:is(:hover, :focus-within) .notice-detail[data-overflow]) {
    overflow-x: auto;
  }

  :global(.bewly-notification:is(:hover, :focus-within) .notice-detail[data-overflow] .notice-detail-text) {
    animation: none;
  }
}
</style>
