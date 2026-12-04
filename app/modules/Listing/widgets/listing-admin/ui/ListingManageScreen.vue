<script setup lang="ts">
import type { AleanTourBookingAdminListResponse } from '#shared/types/response/alean-tour-booking-admin.response'
import { apiFetch } from '~/common/api/client'
import { useAuthUser } from '~/common/auth/useAuthUser'
import AppModal from '~/common/ui/base/AppModal.vue'
import BtnPrimary from '~/common/ui/base/BtnPrimary.vue'
import { ListingBookingApi } from '~/modules/Listing/entities/booking/api/listingBookingApi'
import useListing from '~/modules/Listing/entities/listing/model/useListing'
import AleanListingAdminForm from '~/modules/Listing/widgets/listing-admin/ui/AleanListingAdminForm.vue'
import BookingCalendarModal from '~/modules/Listing/widgets/listing-admin/ui/BookingCalendarModal.vue'
import BookingsAdminList from '~/modules/Listing/widgets/listing-admin/ui/BookingsAdminList.vue'
import ListingStatistic from '~/modules/Listing/widgets/listing-admin/ui/ListingStatistic.vue'
import TourBookingsAdminList from '~/modules/Listing/widgets/listing-admin/ui/TourBookingsAdminList.vue'
import UpdateScoreForm from './UpdateScoreForm.vue'

const authUser = useAuthUser()
const route = useRoute()
const router = useRouter()
const { mainListingData, listingSourceType } = useListing()
const listingData = computed(() => mainListingData.value)
const listingId = computed(() => listingData.value?.id ?? null)
const isAleanListing = computed(() => listingSourceType.value === 'ALEAN')
const isAdmin = computed(() => authUser.value?.role === 'ADMIN')

const tabs = computed(() => [
  { value: 'bookings', label: 'Бронирования' },
  { value: 'calendar', label: 'Календарь' },
  ...(isAleanListing.value
    ? [
        { value: 'tours', label: 'Туры' }
      ]
    : []),
  { value: 'notes', label: 'Заметки' },
  { value: 'stats', label: 'Статистика' },
  { value: 'score', label: 'Позиция' },
  ...(isAleanListing.value
    ? [
        { value: 'hotel', label: 'Отель' }
      ]
    : [])
])

const currentTab = computed(() => {
  const raw = Array.isArray(route.query.tab)
    ? route.query.tab[0]
    : route.query.tab
  return tabs.value.some(tab => tab.value === raw)
    ? String(raw)
    : (tabs.value[0]?.value ?? 'bookings')
})

function setTab(value: string | number) {
  router.replace({
    query: {
      ...route.query,
      tab: String(value)
    }
  })
}

onMounted(() => {
  if (route.query.tab !== currentTab.value)
    setTab(currentTab.value)
})

type ListingBookingsResponse = Awaited<ReturnType<typeof ListingBookingApi.fetchBookings>>

const { data } = await useAsyncData<ListingBookingsResponse>('listing-bookings', async () => {
  if (!listingId.value)
    return { bookings: [] }
  return ListingBookingApi.fetchBookings(listingId.value)
})

const { data: tourBookings } = await useAsyncData<AleanTourBookingAdminListResponse>(
  'listing-tour-bookings',
  async () => {
    if (!listingId.value || !isAleanListing.value) {
      return {
        items: [],
        summary: {
          bookings: 0,
          totalPrice: 0,
          prepay: 0,
          nights: 0
        }
      }
    }
    return apiFetch(`/api/alean-tours/admin/listing/${listingId.value}`)
  }
)

const { data: listingNote } = await useAsyncData<{ note: string | null }>(
  'listing-note',
  async () => {
    if (!listingId.value)
      return { note: null }
    return apiFetch(`/api/listing-note/${listingId.value}`)
  }
)

const noteText = ref(listingNote.value?.note || '')
const listingDeleteOpen = ref(false)
const managers = await apiFetch<{ id: number, fullName: string }[]>('/api/users/load-managers')
const selectedManagerId = ref<number | null>(listingData.value?.manager?.id ?? null)

watch(
  () => listingData.value?.manager?.id,
  (managerId) => {
    selectedManagerId.value = managerId ?? null
  }
)

const title = computed(() => {
  const current = listingData.value
  if (!current)
    return ''
  if ('HotelName' in current && current.HotelName)
    return current.HotelName
  return current.title
})

const place = computed(() => {
  const current = listingData.value
  if (!current)
    return ''
  return [current.city?.name, current.address].filter(Boolean).join(', ')
})

const publicHref = computed(() => {
  const current = listingData.value
  if (!current)
    return '/'
  if (isAleanListing.value && 'CID' in current && current.CID)
    return `/hotel/${current.CID}`
  return `/listing/${current.id}`
})

const published = computed(() => Boolean(listingData.value?.validated))
const needsManager = computed(() => isAleanListing.value && !listingData.value?.manager)
const showModeration = computed(() => isAdmin.value && !isAleanListing.value && !published.value)

async function createNote() {
  if (!listingId.value)
    return
  await useFetch(`/api/listing-note/${listingId.value}`, {
    method: 'POST',
    body: { note: noteText.value }
  })
}

async function deleteListing() {
  if (!listingId.value)
    return
  await apiFetch(`/api/listing/admin/${listingId.value}`, { method: 'DELETE' })
  await navigateTo('/search')
}

async function setManager() {
  if (!selectedManagerId.value || !listingId.value)
    return
  await apiFetch(`/api/listing/set-manager/${listingId.value}`, {
    method: 'POST',
    body: { managerId: selectedManagerId.value }
  })
  window.location.reload()
}

async function publishListing() {
  if (!listingId.value)
    return
  if (!listingData.value?.manager) {
    await setManager()
    return
  }
  await apiFetch(`/api/listing/confirm-changes/${listingId.value}`)
  window.location.reload()
}
</script>

<template>
  <div v-if="listingData" class="flex flex-col gap-6">
    <section class="rounded-2xl border border-neutral-200 bg-white p-5">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <p class="m-0 text-sm text-secondary-500">
            Объект №{{ listingData.id }}
          </p>
          <h1 class="m-0 mt-1 text-2xl font-semibold text-secondary-900">
            {{ title }}
          </h1>
          <p v-if="place" class="m-0 mt-1 text-sm text-secondary-500">
            {{ place }}
          </p>
          <p class="m-0 mt-2 text-sm text-secondary-700">
            {{ published ? 'Опубликован' : 'Не опубликован' }}
            <span v-if="listingData.manager"> · {{ listingData.manager.name }}</span>
          </p>
        </div>
        <UButton variant="outline" color="neutral" :to="publicHref" icon="i-lucide-arrow-up-right">
          На страницу объекта
        </UButton>
      </div>
      <div
        v-if="isAdmin"
        class="mt-5 flex flex-col gap-3 border-t border-neutral-200 pt-4 sm:flex-row sm:flex-wrap sm:items-center"
      >
        <USelect
          :model-value="selectedManagerId ?? undefined"
          class="w-full sm:w-64"
          :items="managers.map((manager) => ({ label: manager.fullName, value: manager.id }))"
          value-key="value"
          label-key="label"
          @update:model-value="selectedManagerId = $event == null ? null : Number($event)"
        />
        <UButton color="primary" variant="ghost" @click="setManager">
          Сохранить
        </UButton>
        <UButton v-if="showModeration || needsManager" color="primary" @click="publishListing">
          Опубликовать
        </UButton>
        <UButton
          color="error"
          variant="soft"
          class="sm:ml-auto"
          @click="listingDeleteOpen = true"
        >
          Удалить объект
        </UButton>
      </div>
    </section>

    <UTabs
      :model-value="currentTab"
      :items="tabs"
      :content="false"
      :ui="{ list: 'flex-nowrap overflow-x-auto', trigger: 'min-w-fit shrink-0 grow-0' }"
      @update:model-value="setTab"
    />

    <BookingsAdminList v-if="currentTab === 'bookings' && data" :bookings="data.bookings" />
    <BookingCalendarModal v-else-if="currentTab === 'calendar'" :bookings="data?.bookings ?? []" />
    <TourBookingsAdminList v-else-if="currentTab === 'tours'" :tours="tourBookings?.items ?? []" />
    <div v-else-if="currentTab === 'notes'" class="flex max-w-2xl flex-col gap-3">
      <UTextarea v-model="noteText" :rows="4" />
      <BtnPrimary class="w-fit" @click="createNote">
        Сохранить
      </BtnPrimary>
    </div>
    <ListingStatistic v-else-if="currentTab === 'stats'" />
    <UpdateScoreForm v-else-if="currentTab === 'score'" />
    <AleanListingAdminForm v-else-if="currentTab === 'hotel'" />

    <AppModal
      v-model:open="listingDeleteOpen"
      title="Удалить объект?"
      description="Вы действительно хотите удалить этот объект?"
      modal-class="max-w-[420px]"
    >
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton variant="ghost" color="neutral" @click="listingDeleteOpen = false">
            Отмена
          </UButton>
          <UButton color="error" @click="deleteListing">
            Удалить
          </UButton>
        </div>
      </template>
    </AppModal>
  </div>
</template>
