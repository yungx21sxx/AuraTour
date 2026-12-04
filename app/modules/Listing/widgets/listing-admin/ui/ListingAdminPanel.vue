<script setup lang="ts">
import { useAuthUser } from '~/common/auth/useAuthUser'
import useListing from '~/modules/Listing/entities/listing/model/useListing'

const authUser = useAuthUser()
const { mainListingData, listingSourceType } = useListing()
const listingData = computed(() => mainListingData.value)

const fullAccess = computed(() =>
  Boolean(authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role))
)
const canManage = computed(() => fullAccess.value)

const canEdit = computed(() => {
  if (!listingData.value)
    return false
  if (fullAccess.value)
    return listingSourceType.value === 'MANUAL'
  return listingData.value.sourceType === 'MANUAL'
})

const editHref = computed(() => {
  const id = listingData.value?.id
  if (!id)
    return undefined
  return fullAccess.value
    ? `/admin/edit-listing/${id}`
    : `/lk/edit-listing/${id}`
})

const manageHref = computed(() => {
  const id = listingData.value?.id
  if (!id)
    return undefined
  return `/admin/listing/${id}`
})

const showActions = computed(() =>
  Boolean(listingData.value && (canEdit.value || canManage.value))
)

const heading = computed(() => {
  if (canManage.value && !canEdit.value)
    return 'Отель из Алеана'
  if (canManage.value)
    return 'Объект можно вести отсюда'
  return 'Это ваш объект'
})

const hint = computed(() => {
  if (canManage.value && canEdit.value)
    return 'Поправьте карточку или откройте панель: там брони, календарь и статистика.'
  if (canManage.value)
    return 'Текст и фото приходят из Алеана. Брони, календарь и статистика — в панели управления.'
  return 'Можно поправить описание, цены и фото.'
})
</script>

<template>
  <section
    v-if="showActions"
    class="mb-6 mt-6 rounded-2xl border border-primary-300 bg-primary-100"
  >
    <div class="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
      <div class="min-w-0">
        <p class="m-0 text-lg font-semibold leading-6 text-primary-800">
          {{ heading }}
        </p>
        <p class="m-0 mt-1 max-w-xl text-sm leading-5 text-secondary-700">
          {{ hint }}
        </p>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
        <UButton
          v-if="canEdit"
          color="primary"
          size="lg"
          class="justify-center"
          :to="editHref"
          icon="i-lucide-pencil"
        >
          Редактировать
        </UButton>
        <UButton
          v-if="canManage"
          color="primary"
          :variant="canEdit ? 'outline' : 'solid'"
          size="lg"
          class="justify-center"
          :to="manageHref"
          icon="i-lucide-layout-dashboard"
        >
          Брони и статистика
        </UButton>
        <UButton
          v-if="fullAccess"
          color="neutral"
          variant="ghost"
          size="lg"
          class="justify-center"
          to="/admin/create-listing"
          icon="i-lucide-plus"
        >
          Новый объект
        </UButton>
      </div>
    </div>
  </section>
</template>
