<script setup lang="ts">
  import { mdiStar, mdiStarOutline, mdiThumbDownOutline, mdiThumbUpOutline } from '@mdi/js';
  import type { ListingReviewsPage, ReviewSource } from '#shared/types/response/review.response';
  import { getWordWithProperEnding } from '#shared/utils/wordForms';
  import { ApiError, apiFetch } from '~/common/api/client';
  import useAuthModal from '~/common/auth/useAuthModal';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const sourceLabel: Record<ReviewSource, string> = {
    USER: 'Гость',
    ADMIN: 'Сотрудник',
    ALEAN: 'Алеан',
  };

  const PREVIEW_LENGTH = 200;

  const { document: listingDocument, mainListingData, listingSourceType } = useListing();
  const authUser = useAuthUser();
  const { openAuthModal } = useAuthModal();
  const page = ref(1);
  const expanded = ref<Record<number, boolean>>({});
  const formOpen = ref(false);
  const text = ref('');
  const rating = ref(0);
  const serviceLiked = ref<boolean | null>(null);
  const authorName = ref('');
  const submitting = ref(false);
  const formError = ref('');
  const listingId = computed(() => mainListingData.value?.id ?? 0);
  const isManual = computed(() => listingSourceType.value === 'MANUAL');
  const isAdmin = computed(() => authUser.value?.role === 'ADMIN');
  const { isMobile } = useDevice();

  const { data, status, refresh } = await useAsyncData(
    () => `listing-reviews:${listingId.value}:${page.value}:${authUser.value?.id ?? 0}`,
    () => {
      if (!listingId.value) {
        return Promise.resolve(null);
      }

      return apiFetch<ListingReviewsPage>(`/api/listing/${listingId.value}/reviews`, {
        query: { page: page.value },
      });
    },
    { watch: [page, listingId, () => authUser.value?.id] },
  );

  const items = computed(() => data.value?.items ?? []);
  const total = computed(() => data.value?.total ?? 0);
  const hasOwnReview = computed(() => data.value?.hasOwnReview ?? false);
  const pageCount = computed(() => {
    const size = data.value?.pageSize ?? 10;
    return Math.max(1, Math.ceil(total.value / size));
  });
  const paginationVisible = computed(() => (unref(isMobile) ? 3 : 7));
  const nameRequired = computed(() => isAdmin.value && hasOwnReview.value);
  const canSubmit = computed(() => {
    if (!text.value.trim() || submitting.value) {
      return false;
    }

    if (isManual.value && rating.value < 1) {
      return false;
    }

    if (!isManual.value && serviceLiked.value == null) {
      return false;
    }

    return !nameRequired.value || authorName.value.trim().length > 0;
  });

  function isLong(value: string) {
    return value.length > PREVIEW_LENGTH;
  }

  function visibleText(id: number, value: string) {
    if (!isLong(value) || expanded.value[id]) {
      return value;
    }

    const slice = value.slice(0, PREVIEW_LENGTH);
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace > 160 ? slice.slice(0, lastSpace) : slice;

    return `${cut.trimEnd()}…`;
  }

  function toggle(id: number) {
    expanded.value = { ...expanded.value, [id]: !expanded.value[id] };
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function formatScore(value: number) {
    return value.toLocaleString('ru-RU', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  }

  function openForm() {
    if (!authUser.value) {
      openAuthModal();
      return;
    }

    formError.value = '';
    formOpen.value = true;
  }

  function onPage(next: number) {
    if (next === page.value) {
      return;
    }

    page.value = next;
    expanded.value = {};
    window.document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function submit() {
    if (!canSubmit.value || !listingId.value) {
      return;
    }

    submitting.value = true;
    formError.value = '';

    try {
      const result = await apiFetch<{
        averageRating: number | null;
        total: number;
      }>(`/api/listing/${listingId.value}/reviews`, {
        method: 'POST',
        body: {
          text: text.value.trim(),
          ...(isManual.value ? { rating: rating.value } : { serviceLiked: serviceLiked.value }),
          ...(isAdmin.value && authorName.value.trim()
            ? { userName: authorName.value.trim() }
            : {}),
        },
      });
      const current = listingDocument.value;

      if (current?.source === 'MANUAL') {
        current.listing.averageRating = result.averageRating;
        current.listing.reviewCount = result.total;
      }

      text.value = '';
      rating.value = 0;
      serviceLiked.value = null;
      authorName.value = '';
      formOpen.value = false;

      if (page.value !== 1) {
        page.value = 1;
      } else {
        await refresh();
      }
    } catch (error) {
      formError.value =
        error instanceof ApiError ? error.statusMessage : 'Не удалось отправить отзыв';
    } finally {
      submitting.value = false;
    }
  }
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-baseline gap-3">
        <h2>Отзывы</h2>
        <span v-if="total" class="text-sm text-md3-onSurfaceVariant">
          {{ getWordWithProperEnding(total, 'отзыв') }}
        </span>
      </div>
      <button
        v-if="!hasOwnReview || isAdmin"
        type="button"
        class="rounded-full bg-md3-primary px-4 py-2 text-sm font-medium text-md3-onPrimary"
        @click="openForm"
      >
        Оставить отзыв
      </button>
    </div>

    <form
      v-if="formOpen"
      class="mb-4 rounded-2xl border border-md3-outlineVariant bg-md3-surface p-4"
      @submit.prevent="submit"
    >
      <label v-if="isAdmin" class="mb-3 block">
        <span class="mb-1 block text-sm text-md3-onSurfaceVariant">
          {{ nameRequired ? 'Имя автора' : 'Имя автора, если отзыв не от вас' }}
        </span>
        <input
          v-model="authorName"
          type="text"
          maxlength="80"
          class="w-full rounded-xl border border-md3-outlineVariant bg-md3-background px-3 py-2 text-md3-onSurface outline-none"
        />
      </label>

      <div v-if="!isManual" class="mb-3">
        <div class="mb-1 text-sm text-md3-onSurfaceVariant">Понравился отдых?</div>
        <div class="flex items-center gap-2" role="radiogroup" aria-label="Понравился отдых">
          <button
            type="button"
            role="radio"
            class="inline-flex h-10 items-center gap-2 rounded-full px-3"
            :class="
              serviceLiked === true
                ? 'bg-md3-primaryContainer text-md3-green'
                : 'bg-md3-background text-md3-onSurfaceVariant'
            "
            :aria-checked="serviceLiked === true"
            aria-label="Понравилось"
            @click="serviceLiked = true"
          >
            <v-icon :icon="mdiThumbUpOutline" size="20" />
            <span class="text-sm">Да</span>
          </button>
          <button
            type="button"
            role="radio"
            class="inline-flex h-10 items-center gap-2 rounded-full px-3"
            :class="
              serviceLiked === false
                ? 'bg-md3-errorContainer text-md3-error'
                : 'bg-md3-background text-md3-onSurfaceVariant'
            "
            :aria-checked="serviceLiked === false"
            aria-label="Не понравилось"
            @click="serviceLiked = false"
          >
            <v-icon :icon="mdiThumbDownOutline" size="20" />
            <span class="text-sm">Нет</span>
          </button>
        </div>
      </div>

      <div v-if="isManual" class="mb-3">
        <div class="mb-1 text-sm text-md3-onSurfaceVariant">Оценка</div>
        <div class="flex items-center gap-1" role="radiogroup" aria-label="Оценка">
          <button
            v-for="star in 5"
            :key="star"
            type="button"
            class="text-md3-primary"
            :aria-label="`${star} из 5`"
            :aria-checked="rating === star"
            role="radio"
            @click="rating = star"
          >
            <v-icon :icon="star <= rating ? mdiStar : mdiStarOutline" size="28" />
          </button>
        </div>
      </div>

      <textarea
        v-model="text"
        rows="4"
        maxlength="5000"
        placeholder="Как прошёл отдых"
        class="w-full rounded-xl border border-md3-outlineVariant bg-md3-background px-3 py-2 text-md3-onSurface outline-none"
      />
      <p v-if="formError" class="m-0 mt-2 text-sm text-md3-error">{{ formError }}</p>
      <div class="mt-3 flex items-center gap-3">
        <button
          type="submit"
          class="rounded-full bg-md3-primary px-4 py-2 text-sm font-medium text-md3-onPrimary disabled:opacity-50"
          :disabled="!canSubmit"
        >
          Отправить
        </button>
        <button
          type="button"
          class="text-sm text-md3-onSurfaceVariant"
          @click="formOpen = false"
        >
          Отмена
        </button>
      </div>
    </form>

    <p v-else-if="hasOwnReview && !isAdmin" class="mb-4 text-sm text-md3-onSurfaceVariant">
      Вы уже оставили отзыв
    </p>

    <div v-if="status === 'pending' && !items.length" class="flex justify-center py-8">
      <v-progress-circular color="primary" indeterminate />
    </div>
    <p v-else-if="!items.length" class="m-0 text-md3-onSurfaceVariant">Отзывов пока нет</p>

    <div v-else class="flex flex-col gap-3" :class="status === 'pending' ? 'opacity-60' : ''">
      <article
        v-for="review in items"
        :key="review.id"
        class="rounded-2xl border border-md3-outlineVariant bg-md3-surface p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-md3-secondaryContainer text-sm font-semibold text-md3-onSecondaryContainer"
            >
              {{ review.userName.trim().charAt(0) }}
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <div class="font-medium text-md3-onSurface">{{ review.userName }}</div>
                <span
                  v-if="isAdmin"
                  class="rounded-full bg-md3-secondaryContainer px-2 py-0.5 text-xs font-medium text-md3-onSecondaryContainer"
                >
                  {{ sourceLabel[review.source] }}
                </span>
              </div>
              <div class="text-sm text-md3-onSurfaceVariant">
                {{ formatDate(review.reviewedAt) }}
              </div>
            </div>
          </div>

          <div class="flex shrink-0 flex-col items-end gap-2">
            <div v-if="review.rating != null" class="flex items-center gap-1 text-md3-primary">
              <v-icon
                v-for="star in 5"
                :key="star"
                :icon="star <= review.rating / 2 ? mdiStar : mdiStarOutline"
                size="16"
              />
              <span class="ml-1 text-sm font-semibold text-md3-onSurface">
                {{ formatScore(review.rating) }}
              </span>
            </div>
            <span
              v-if="review.serviceLiked != null"
              class="inline-flex h-9 w-9 items-center justify-center rounded-full"
              :class="
                review.serviceLiked
                  ? 'bg-md3-primaryContainer text-md3-green'
                  : 'bg-md3-errorContainer text-md3-error'
              "
              :title="review.serviceLiked ? 'Сервис понравился' : 'Сервис не понравился'"
              :aria-label="review.serviceLiked ? 'Сервис понравился' : 'Сервис не понравился'"
            >
              <v-icon
                :icon="review.serviceLiked ? mdiThumbUpOutline : mdiThumbDownOutline"
                size="18"
              />
            </span>
          </div>
        </div>

        <p class="m-0 mt-3 whitespace-pre-line leading-6 text-md3-onSurface">
          {{ visibleText(review.id, review.text) }}
        </p>
        <button
          v-if="isLong(review.text)"
          type="button"
          class="mt-2 cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-md3-primary"
          @click="toggle(review.id)"
        >
          {{ expanded[review.id] ? 'Скрыть' : 'Читать дальше' }}
        </button>
      </article>
    </div>

    <v-pagination
      v-if="pageCount > 1"
      :model-value="page"
      :length="pageCount"
      :total-visible="paginationVisible"
      density="comfortable"
      color="primary"
      class="mt-4 max-w-full overflow-x-auto [&_.v-pagination__list]:flex-nowrap"
      @update:model-value="onPage"
    />
  </div>
</template>
