<script setup lang="ts">
import { settings } from '~/logic'
import type { FontSettingKey } from '~/logic/fontSettings'
import { canLoadFont, fontDefaults } from '~/logic/fontSettings'

import SettingsItem from '../components/SettingsItem.vue'

const fontFields = [
  { key: 'chineseFont', label: 'settings.font_chinese', sample: '' },
  { key: 'latinFont', label: 'settings.font_latin', sample: 'The quick brown fox jumps over the lazy dog.' },
  { key: 'numberFont', label: 'settings.font_numbers', sample: '0123456789' },
] as const

const names = reactive<Record<FontSettingKey, string>>({
  chineseFont: settings.value.chineseFont.family,
  latinFont: settings.value.latinFont.family,
  numberFont: settings.value.numberFont.family,
})
const unavailable = reactive<Partial<Record<FontSettingKey, boolean>>>({})

for (const { key } of fontFields) {
  const fallback = fontDefaults[key]
  watch(() => settings.value[key].family, (family) => {
    if (names[key].trim() || family !== fallback.family)
      names[key] = family
  }, { flush: 'sync' })
  watch(() => names[key], (value, _, onCleanup) => {
    unavailable[key] = false
    const family = value.trim() === '微软雅黑' ? fontDefaults.chineseFont.family : value.trim()
    if (family === settings.value[key].family)
      return

    let cancelled = false
    const timer = setTimeout(async () => {
      if (!family || family.toLowerCase() === fallback.family.toLowerCase()) {
        settings.value[key] = fallback
        return
      }

      const available = await canLoadFont(family)
      if (cancelled)
        return
      if (available)
        settings.value[key] = { family, regular: family }
      else
        unavailable[key] = true
    }, 350)
    onCleanup(() => {
      cancelled = true
      clearTimeout(timer)
    })
  }, { flush: 'sync' })
}
</script>

<template>
  <SettingsItem v-for="field in fontFields" :key="field.key">
    <template #title>
      <div class="font-row">
        <label :for="field.key">{{ $t(field.label) }}</label>
        <span class="font-preview" :aria-label="$t('settings.font_preview')">
          {{ field.sample || $t('settings.font_preview_sample') }}
        </span>
      </div>
    </template>
    <div class="font-input" w-full>
      <Input
        :id="field.key"
        v-model="names[field.key]"
        class="font-name"
        :title="names[field.key]"
        :placeholder="fontDefaults[field.key].family"
        :aria-invalid="!!unavailable[field.key]"
        autocomplete="off"
        spellcheck="false"
      />
      <p v-if="unavailable[field.key]" role="status" mt-2 text="sm $bew-error-color">
        {{ $t('settings.local_font_unavailable') }}
      </p>
    </div>
  </SettingsItem>
</template>

<style scoped lang="scss">
.font-input :deep(.font-name) {
  min-width: 0;
  width: 0;
  overflow: hidden;
}

.font-input :deep(.font-name:not(:focus)) {
  text-overflow: ellipsis;
}

.font-row {
  display: grid;
  grid-template-columns: 20% 1fr;
  align-items: center;
  gap: 0.75rem;
}

.font-preview {
  text-align: center;
  overflow-wrap: anywhere;
  font-family: var(--bew-fonts);
}

@media (max-width: 800px) {
  .font-row {
    grid-template-columns: 1fr;
    gap: 0.25rem;
  }

  .font-preview {
    text-align: start;
  }
}
</style>
