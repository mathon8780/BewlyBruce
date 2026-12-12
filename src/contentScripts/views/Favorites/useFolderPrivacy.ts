import type { Ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { useNotification } from '~/composables/useNotification'
import type { Info as FavoriteFolderInfo } from '~/models/video/favorite'
import type { List as CategoryItem } from '~/models/video/favoriteCategory'
import api from '~/utils/api'
import { getCSRF, getUserID } from '~/utils/main'

export function useFolderPrivacy(
  favoriteCategories: Ref<CategoryItem[]>,
  selectedCategory: Ref<CategoryItem | undefined>,
  isUpdating: Ref<boolean>,
  actionsDisabled: Readonly<Ref<boolean>>,
  alive: () => boolean,
) {
  const { t } = useI18n()
  const notify = useNotification()
  const armedPrivacy = ref<{ id: number, until: number }>()
  const savingPrivacy = ref<number>()
  let privacyTimer: ReturnType<typeof setTimeout> | undefined
  function isPrivateFolder(folder: { attr: number }) {
    return (folder.attr & 1) === 1
  }

  function privacyLabel(folder: CategoryItem) {
    const isPrivate = isPrivateFolder(folder)
    const key = armedPrivacy.value?.id === folder.id
      ? (isPrivate ? 'confirm_public' : 'confirm_private')
      : (isPrivate ? 'make_public' : 'make_private')
    return t(`favorites.${key}`, { folder: folder.title })
  }

  function cancelPrivacy() {
    clearTimeout(privacyTimer)
    armedPrivacy.value = undefined
  }

  async function handlePrivacy(folder: CategoryItem) {
    const csrf = getCSRF()
    const mid = getUserID()
    if (actionsDisabled.value || !csrf || !mid)
      return
    const armed = armedPrivacy.value
    cancelPrivacy()
    if (!armed || armed.id !== folder.id || armed.until <= performance.now()) {
      armedPrivacy.value = { id: folder.id, until: performance.now() + 3000 }
      privacyTimer = setTimeout(cancelPrivacy, 3000)
      return
    }

    const makePrivate = !isPrivateFolder(folder)
    isUpdating.value = true
    savingPrivacy.value = folder.id
    try {
      const result: { code: number, data?: FavoriteFolderInfo } = await api.favorite.getFavoriteFolderInfo({ media_id: folder.id })
      const info = result.data
      if (!alive() || getUserID() !== mid || getCSRF() !== csrf)
        return
      if (result.code !== 0 || !info || String(info.mid) !== mid)
        throw new Error('Favorite folder is unavailable')

      if (makePrivate !== isPrivateFolder(info)) {
        const update = await api.favorite.editFavoriteFolder({
          media_id: folder.id,
          title: info.title,
          intro: info.intro,
          cover: info.cover,
          privacy: makePrivate ? 1 : 0,
          csrf,
        })
        if (update?.code !== 0)
          throw new Error(update?.message)
      }
      if (!alive() || getUserID() !== mid)
        return
      const attr = makePrivate ? info.attr | 1 : info.attr & ~1
      favoriteCategories.value = favoriteCategories.value.map(item => item.id === folder.id ? { ...item, attr } : item)
      if (selectedCategory.value?.id === folder.id)
        selectedCategory.value = { ...selectedCategory.value, attr }
      notify.success(t(makePrivate ? 'favorites.now_private' : 'favorites.now_public'), { detail: folder.title })
    }
    catch {
      if (alive())
        notify.error(t('common.operation_failed'), { detail: folder.title })
    }
    finally {
      isUpdating.value = false
      savingPrivacy.value = undefined
    }
  }

  return { armedPrivacy, savingPrivacy, isPrivateFolder, privacyLabel, cancelPrivacy, handlePrivacy }
}
