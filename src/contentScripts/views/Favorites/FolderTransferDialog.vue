<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import Dialog from '~/components/Dialog.vue'
import type { List as CategoryItem } from '~/models/video/favoriteCategory'

defineProps<{
  transferAction: 'copy' | 'move'
  selectedCount: number
  destinationFolders: CategoryItem[]
  isUpdating: boolean
  actionsDisabled: boolean
}>()
const emit = defineEmits<{
  confirm: [folderID: number]
  close: []
}>()
const { t } = useI18n()
const targetFolderID = ref<number>()
</script>

<template>
  <Dialog
    append-to-bewly-body
    :title="t(transferAction === 'copy' ? 'favorites.copy_to' : 'favorites.move_to')"
    :desc="t('favorites.selected_count', { count: selectedCount })"
    max-width="calc(100vw - 2rem)"
    content-max-height="min(50dvh, 360px)"
    :loading="isUpdating"
    :confirm-disabled="targetFolderID === undefined"
    @confirm="targetFolderID !== undefined && emit('confirm', targetFolderID)"
    @close="emit('close')"
  >
    <fieldset m-0 p-0 border-none>
      <legend mb-2 text="sm $bew-text-2">
        {{ t('favorites.target_folder') }}
      </legend>
      <label
        v-for="folder in destinationFolders"
        :key="folder.id"
        flex="~ items-center gap-3"
        rounded="$bew-radius"
        p="x-2 y-2"
        bg="hover:$bew-fill-2"
        cursor-pointer
      >
        <input
          v-model="targetFolderID"
          name="favorite-destination"
          type="radio"
          :value="folder.id"
          :disabled="actionsDisabled"
          style="accent-color: var(--bew-theme-color)"
          shrink-0
        >
        <span break-anywhere>{{ folder.title }}</span>
      </label>
    </fieldset>
  </Dialog>
</template>
