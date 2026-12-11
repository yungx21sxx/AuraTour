<script setup lang="ts">
import type { ListingReviewItem, ListingReviewsPage, ReviewSource } from '#shared/types/response/review.response'
import { getWordWithProperEnding } from '#shared/utils/wordForms'
import { ApiError, apiFetch } from '~/common/api/client'
import useAuthModal from '~/common/auth/useAuthModal'
import { useAuthUser } from '~/common/auth/useAuthUser'
import useListing from '~/modules/Listing/entities/listing/model/useListing'

const sourceLabel: Record<ReviewSource, string> = {
  USER: 'Гость',
  ADMIN: 'Сотрудник',
  ALEAN: 'Алеан'
}

const PREVIEW_LENGTH = 200

const { document: listingDocument, mainListingData, listingSourceType } = useListing()
const authUser = useAuthUser()
const { openAuthModal } = useAuthModal()
const page = ref(1)
const expanded = ref<Record<number, boolean>>({})
const formOpen = ref(false)
const editingId = ref<number | null>(null)
const submitting = ref(false)
const deletingId = ref<number | null>(null)
const confirmDeleteId = ref<number | null>(null)
const formError = ref('')
const formState = reactive({
  text: '',
  rating: 0,
  serviceLiked: null as boolean | null,
  firstName: '',
  lastName: '',
  reviewedAt: ''
})
const listingId = computed(() => mainListingData.value?.id ?? 0)
const isManual = computed(() => listingSourceType.value === 'MANUAL')
const isStaff = computed(() =>
  authUser.value?.role === 'ADMIN' || authUser.value?.role === 'MANAGER'
)
const { isMobile } = useDevice()

const { data, status, refresh } = await useAsyncData(
  () => `listing-reviews:${listingId.value}:${page.value}:${authUser.value?.id ?? 0}`,
  () => {
    if (!listingId.value) {
      return Promise.resolve(null)
    }

    return apiFetch<ListingReviewsPage>(`/api/listing/${listingId.value}/reviews`, {
      query: { page: page.value }
    })
  },
  {
    server: false,
    lazy: true,
    watch: [
      page,
      listingId,
      () => authUser.value?.id
    ]
  }
)

const reviewsLoading = computed(() => status.value === 'pending' || status.value === 'idle')

const items = computed(() => data.value?.items ?? [])
const total = computed(() => data.value?.total ?? 0)
const hasOwnReview = computed(() => data.value?.hasOwnReview ?? false)
const pageSize = computed(() => data.value?.pageSize ?? 10)
const nameRequired = computed(() => isStaff.value && hasOwnReview.value)

function validate(form: typeof formState) {
  const errors: { name: string, message: string }[] = []
  const guestName = form.firstName.trim() || form.lastName.trim()

  if (!form.text.trim())
    errors.push({ name: 'text', message: 'Напишите отзыв' })

  if (isManual.value && form.rating < 0.5)
    errors.push({ name: 'rating', message: 'Поставьте оценку' })

  if (!isManual.value && form.serviceLiked == null)
    errors.push({ name: 'serviceLiked', message: 'Оцените отдых' })

  if (nameRequired.value || guestName) {
    if (!form.firstName.trim())
      errors.push({ name: 'firstName', message: 'Укажите имя' })

    if (!form.lastName.trim())
      errors.push({ name: 'lastName', message: 'Укажите фамилию' })

    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.reviewedAt))
      errors.push({ name: 'reviewedAt', message: 'Укажите дату' })
  }

  return errors
}

function isLong(value: string) {
  return value.length > PREVIEW_LENGTH
}

function visibleText(id: number, value: string) {
  if (!isLong(value) || expanded.value[id]) {
    return value
  }

  const slice = value.slice(0, PREVIEW_LENGTH)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > 160
    ? slice.slice(0, lastSpace)
    : slice

  return `${cut.trimEnd()}…`
}

function toggle(id: number) {
  expanded.value = { ...expanded.value, [id]: !expanded.value[id] }
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

function fiveScore(value: number) {
  return value / 2
}

function formatFive(value: number) {
  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: Number.isInteger(value)
      ? 0
      : 1,
    maximumFractionDigits: 1
  })
}

function resetForm() {
  formState.text = ''
  formState.rating = 0
  formState.serviceLiked = null
  formState.firstName = ''
  formState.lastName = ''
  formState.reviewedAt = ''
  editingId.value = null
}

function closeForm() {
  formOpen.value = false
  editingId.value = null
}

function openForm() {
  if (!authUser.value) {
    openAuthModal()
    return
  }

  resetForm()
  formError.value = ''
  formOpen.value = true
}

function dateInputValue(value: string) {
  const date = new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

function startEdit(review: ListingReviewItem) {
  const parts = review.userName.trim().split(/\s+/)
  const guest = review.userName.trim() === 'Гость'

  editingId.value = review.id
  formError.value = ''
  formState.text = review.text
  formState.rating = review.rating == null
    ? 0
    : review.rating / 2
  formState.serviceLiked = review.serviceLiked
  formState.firstName = guest
    ? ''
    : parts[0] ?? ''
  formState.lastName = guest
    ? ''
    : parts.slice(1).join(' ')
  formState.reviewedAt = dateInputValue(review.reviewedAt)
  formOpen.value = true
  confirmDeleteId.value = null
}

function onPage(next: number) {
  if (next === page.value) {
    return
  }

  page.value = next
  expanded.value = {}
  window.document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const paginationWrap = ref<HTMLElement | null>(null)
const pageSiblings = ref(1)
let paginationObserver: ResizeObserver | null = null

function fitPageButtons() {
  const wrap = paginationWrap.value
  if (!wrap?.clientWidth)
    return

  const list = wrap.querySelector('[data-slot="list"]')
  const buttons = list
    ? [...list.children]
    : []
  let buttonWidth = 36
  for (const button of buttons) {
    buttonWidth = Math.max(buttonWidth, button.getBoundingClientRect().width)
  }

  const gap = list
    ? Number.parseFloat(getComputedStyle(list).columnGap) || 4
    : 4
  const controls = isMobile.value ? 2 : 4
  const slot = buttonWidth + gap
  let count = Math.floor((wrap.clientWidth + gap) / slot) - controls
  if (count < 1)
    count = 1
  if (count % 2 === 0)
    count -= 1

  const next = (count - 1) / 2
  if (next !== pageSiblings.value)
    pageSiblings.value = next
}

watch(paginationWrap, (element) => {
  paginationObserver?.disconnect()
  if (!element)
    return

  paginationObserver = new ResizeObserver(() => {
    fitPageButtons()
  })
  paginationObserver.observe(element)
  fitPageButtons()
})

onBeforeUnmount(() => {
  paginationObserver?.disconnect()
})

async function submit() {
  if (!listingId.value)
    return

  submitting.value = true
  formError.value = ''

  try {
    const result = await apiFetch<{
      averageRating: number | null
      total: number
    }>(
      editingId.value
        ? `/api/listing/${listingId.value}/reviews/${editingId.value}`
        : `/api/listing/${listingId.value}/reviews`,
      {
        method: editingId.value ? 'PATCH' : 'POST',
        body: {
          text: formState.text.trim(),
          ...(isManual.value
            ? { rating: formState.rating }
            : { serviceLiked: formState.serviceLiked }),
          ...(isStaff.value && (formState.firstName.trim() || formState.lastName.trim())
            ? {
                firstName: formState.firstName.trim(),
                lastName: formState.lastName.trim(),
                reviewedAt: formState.reviewedAt
              }
            : isStaff.value && formState.reviewedAt
              ? { reviewedAt: formState.reviewedAt }
              : {})
        }
      }
    )
    const current = listingDocument.value

    if (current?.source === 'MANUAL') {
      current.listing.averageRating = result.averageRating
      current.listing.reviewCount = result.total
    }

    const wasEdit = editingId.value != null
    resetForm()
    formOpen.value = false

    if (!wasEdit && page.value !== 1) {
      page.value = 1
    } else {
      await refresh()
    }
  } catch (error) {
    formError.value
      = error instanceof ApiError
        ? error.statusMessage
        : 'Не удалось сохранить отзыв'
  } finally {
    submitting.value = false
  }
}

async function removeReview(reviewId: number) {
  if (!listingId.value || deletingId.value !== null)
    return

  formError.value = ''
  confirmDeleteId.value = null

  deletingId.value = reviewId

  try {
    const result = await apiFetch<{
      averageRating: number | null
      total: number
    }>(`/api/listing/${listingId.value}/reviews/${reviewId}`, {
      method: 'DELETE'
    })
    const current = listingDocument.value

    if (current?.source === 'MANUAL') {
      current.listing.averageRating = result.averageRating
      current.listing.reviewCount = result.total
    }

    await refresh()

    if (data.value && data.value.page !== page.value)
      page.value = data.value.page
  } catch (error) {
    formError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось удалить отзыв'
  } finally {
    deletingId.value = null
  }
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-baseline gap-3">
        <h2 class="text-2xl font-semibold text-secondary-900">
          Отзывы
        </h2>
        <span v-if="total" class="text-sm text-secondary-500">
          {{ getWordWithProperEnding(total, 'отзыв') }}
        </span>
      </div>
      <UButton v-if="!hasOwnReview || isStaff" color="primary" class="rounded-full" @click="openForm">
        Оставить отзыв
      </UButton>
    </div>

    <UForm
      v-if="formOpen"
      :state="formState"
      :validate="validate"
      class="mb-4 rounded-2xl border border-neutral-200 bg-white p-4"
      @submit="submit"
    >
      <div v-if="isStaff" class="mb-3 grid gap-3 sm:grid-cols-2">
        <UFormField name="firstName" label="Имя" :required="nameRequired">
          <UInput v-model="formState.firstName" maxlength="40" class="w-full" />
        </UFormField>
        <UFormField name="lastName" label="Фамилия" :required="nameRequired">
          <UInput v-model="formState.lastName" maxlength="40" class="w-full" />
        </UFormField>
        <UFormField name="reviewedAt" label="Дата отзыва" :required="nameRequired" class="sm:col-span-2">
          <UInput v-model="formState.reviewedAt" type="date" class="w-full" />
        </UFormField>
      </div>

      <UFormField v-if="!isManual" name="serviceLiked" label="Понравился отдых?" required class="mb-3">
        <div class="flex items-center gap-2" role="radiogroup" aria-label="Понравился отдых">
          <UButton
            type="button"
            role="radio"
            color="neutral"
            variant="soft"
            class="rounded-full"
            :class="formState.serviceLiked === true ? 'bg-primary-500 text-white' : ''"
            :aria-checked="formState.serviceLiked === true"
            aria-label="Понравилось"
            icon="i-lucide-thumbs-up"
            @click="formState.serviceLiked = true"
          >
            Да
          </UButton>
          <UButton
            type="button"
            role="radio"
            color="neutral"
            variant="soft"
            class="rounded-full"
            :class="formState.serviceLiked === false ? 'bg-red-100 text-red-700' : ''"
            :aria-checked="formState.serviceLiked === false"
            aria-label="Не понравилось"
            icon="i-lucide-thumbs-down"
            @click="formState.serviceLiked = false"
          >
            Нет
          </UButton>
        </div>
      </UFormField>

      <UFormField v-if="isManual" name="rating" label="Оценка" required class="mb-3">
        <div class="flex items-center gap-2">
          <UInputRating
            v-model="formState.rating"
            :step="0.5"
            color="warning"
            size="lg"
            :ui="{ icon: 'fill-current', emptyIcon: 'text-neutral-300' }"
          />
          <span v-if="formState.rating" class="text-sm font-semibold text-secondary-900">
            {{ formatFive(formState.rating) }}
          </span>
        </div>
      </UFormField>

      <UFormField name="text" required>
        <UTextarea
          v-model="formState.text"
          :rows="4"
          :maxlength="5000"
          placeholder="Как прошёл отдых"
          class="w-full"
        />
      </UFormField>
      <p v-if="formError" class="m-0 mt-2 text-sm text-red-600">
        {{ formError }}
      </p>
      <div class="mt-3 flex items-center gap-3">
        <UButton type="submit" color="primary" class="rounded-full" :loading="submitting">
          {{ editingId ? 'Сохранить' : 'Отправить' }}
        </UButton>
        <UButton type="button" color="neutral" variant="ghost" @click="closeForm">
          Отмена
        </UButton>
      </div>
    </UForm>

    <p v-else-if="hasOwnReview && !isStaff" class="mb-4 text-sm text-secondary-500">
      Вы уже оставили отзыв
    </p>

    <p v-if="formError && !formOpen" class="mb-4 text-sm text-red-600">
      {{ formError }}
    </p>

    <div v-if="reviewsLoading" class="flex justify-center py-8">
      <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-primary-700" />
    </div>
    <p v-else-if="!items.length" class="m-0 text-secondary-500">
      Отзывов пока нет
    </p>

    <div v-else class="flex flex-col gap-3">
      <article
        v-for="review in items"
        :key="review.id"
        class="rounded-2xl border border-neutral-200 bg-white p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <div
              class="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-800"
            >
              {{ review.userName.trim().charAt(0) }}
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <div class="font-medium text-secondary-900">
                  {{ review.userName }}
                </div>
                <UBadge v-if="isStaff" color="neutral" variant="soft">
                  {{ sourceLabel[review.source] }}
                </UBadge>
                <UButton
                  v-if="review.canEdit"
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-pencil"
                  aria-label="Изменить отзыв"
                  @click="startEdit(review)"
                />
                <UButton
                  v-if="review.canEdit && confirmDeleteId !== review.id"
                  size="xs"
                  color="error"
                  variant="ghost"
                  icon="i-lucide-trash-2"
                  aria-label="Удалить отзыв"
                  @click="confirmDeleteId = review.id"
                />
                <template v-else-if="review.canEdit">
                  <UButton
                    size="xs"
                    color="error"
                    :loading="deletingId === review.id"
                    @click="removeReview(review.id)"
                  >
                    Удалить
                  </UButton>
                  <UButton
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    @click="confirmDeleteId = null"
                  >
                    Нет
                  </UButton>
                </template>
              </div>
              <div class="text-sm text-secondary-500">
                {{ formatDate(review.reviewedAt) }}
              </div>
            </div>
          </div>

          <div class="flex shrink-0 flex-col items-end gap-2">
            <div v-if="review.rating != null" class="flex items-center gap-1">
              <UInputRating
                :model-value="fiveScore(review.rating)"
                readonly
                :step="0.5"
                color="warning"
                size="sm"
                :ui="{ icon: 'fill-current', emptyIcon: 'text-neutral-300' }"
              />
              <span class="text-sm font-semibold text-secondary-900">
                {{ formatFive(fiveScore(review.rating)) }}
              </span>
            </div>
            <span
              v-if="review.serviceLiked != null"
              class="inline-flex size-9 items-center justify-center rounded-full"
              :class="
                review.serviceLiked ? 'bg-primary-100 text-primary-800' : 'bg-red-100 text-red-700'
              "
              :title="review.serviceLiked ? 'Сервис понравился' : 'Сервис не понравился'"
              :aria-label="review.serviceLiked ? 'Сервис понравился' : 'Сервис не понравился'"
            >
              <UIcon
                :name="review.serviceLiked ? 'i-lucide-thumbs-up' : 'i-lucide-thumbs-down'"
                class="size-[18px]"
              />
            </span>
          </div>
        </div>

        <p class="m-0 mt-3 whitespace-pre-line leading-6 text-secondary-900">
          {{ visibleText(review.id, review.text) }}
        </p>
        <button
          v-if="isLong(review.text)"
          type="button"
          class="mt-2 cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-primary-700"
          @click="toggle(review.id)"
        >
          {{ expanded[review.id] ? 'Скрыть' : 'Читать дальше' }}
        </button>
      </article>
    </div>

    <div v-if="total > pageSize" ref="paginationWrap" class="mt-4">
      <UPagination
        :page="page"
        :total="total"
        :items-per-page="pageSize"
        :sibling-count="pageSiblings"
        :show-controls="!isMobile"
        size="sm"
        :ui="{ list: 'justify-center' }"
        @update:page="onPage"
      >
        <template v-if="isMobile" #prev>
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-chevron-left"
            aria-label="Предыдущая страница"
          />
        </template>
        <template v-if="isMobile" #next>
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-chevron-right"
            aria-label="Следующая страница"
          />
        </template>
      </UPagination>
    </div>
  </div>
</template>
