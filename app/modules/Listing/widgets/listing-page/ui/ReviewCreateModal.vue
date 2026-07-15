<script setup lang="ts">
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import type { IReviewResponse } from '~/modules/Listing/entities/listing/model/response.types';
  import type { ReviewCreateDTO } from '~/modules/Listing/entities/listing/model/dto.types';
  import { mdiCalendarMonthOutline, mdiClose } from '@mdi/js';
  import { formatDate } from '~/shared/lib/listing/dates';
  import DateRangePickModal from '~/shared/ui/base/DateRangePickModal.vue';
  import BtnPrimary from '~/shared/ui/base/BtnPrimary.vue';
  import { ref } from 'vue';
  import { ReviewsApi } from '~/modules/Listing/api/reviews.api';
  import type { H3Error } from 'h3';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const authUser = useAuthUser();

  const isLoading = ref(false);
  const serverErrors = ref<string[]>([]);
  const isOpen = defineModel<boolean>('isOpen');
  const emits = defineEmits<{
    onSave: [];
  }>();

  const { reviewToUpdate, isAdmin, reviewId } = defineProps<{
    reviewToUpdate: ReviewCreateDTO | null;
    isAdmin: boolean;
    reviewId: number | null;
  }>();

  const { listing } = useListing();

  const formRef = ref();
  const createDate = ref<Date>(new Date());
  const ratingInput = ref<number>(5);
  const datePickerModal = ref(false);
  const nameInput = ref('');
  const textInput = ref('');

  const dateRange = ref<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });

  watch(
    () => reviewToUpdate,
    (review) => {
      if (!review) {
        createDate.value = new Date();
        ratingInput.value = 5;
        nameInput.value = '';
        textInput.value = '';

        dateRange.value = {
          start: null,
          end: null,
        };
        return;
      }

      createDate.value = new Date(review.createdAt ?? new Date());
      ratingInput.value = review.rating;
      nameInput.value = review.userName ?? '';
      textInput.value = review.text;

      dateRange.value = {
        start: review.listingCheckIn,
        end: review.listingCheckOut,
      };
    },
  );

  const nameRules = [(v: string) => !!v || 'Придумаете имя.'];

  const textRules = [(v: string) => !!v || 'Поле обязательно для заполнения'];

  const { isMobile } = useDevice();

  const submit = async () => {
    if (!dateRange.value.start || !dateRange.value.end) {
      serverErrors.value = ['Не выбранны даты проживания.'];
      return;
    }
    if (formRef.value) {
      const { valid } = await formRef.value.validate();
      if (!valid) {
        return;
      }
    } else {
      console.error('Form ref is not defined');
      return;
    }
    isLoading.value = true;
    serverErrors.value = [];

    try {
      await ReviewsApi.createOrUpdateReview(
        reviewToUpdate ? 'UPDATE' : 'CREATE',
        isAdmin,
        {
          text: textInput.value,
          rating: ratingInput.value,
          userName: nameInput.value,
          createdAt: createDate.value,
          listingCheckIn: dateRange.value.start,
          listingCheckOut: dateRange.value.end,
          listingId: listing.value.id,
        },
        reviewId,
      );
      createDate.value = new Date();
      nameInput.value = '';
      textInput.value = '';
      serverErrors.value = [];
      emits('onSave');
    } catch (error: unknown) {
      const h3Error = error as H3Error<{ message?: string }>;
      if (h3Error?.data?.message) {
        serverErrors.value = [h3Error.data.message];
      } else {
        serverErrors.value = ['Произошла ошибка на стороне сервера.'];
      }
    } finally {
      isLoading.value = false;
    }
  };
</script>

<template>
  <v-dialog v-model="isOpen" :fullscreen="isMobile" :max-width="500">
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="isOpen = false" />
        <v-toolbar-title>
          {{ reviewToUpdate ? 'Редактировать отзыв' : 'Новый отзыв' }}
        </v-toolbar-title>
      </v-toolbar>
      <v-card-item>
        <v-form ref="formRef" class="mt-4" @submit.prevent="submit">
          <v-text-field
            v-if="isAdmin"
            v-model="nameInput"
            :rules="nameRules"
            label="Придумайте имя"
          />
          <v-text-field
            v-if="isAdmin"
            v-model="createDate"
            type="date"
            label="Когда был оставлен отзыв?"
            :prepend-icon="mdiCalendarMonthOutline"
          ></v-text-field>
          <v-textarea v-model="textInput" :rules="textRules" label="Текст отзыва" />
          <v-card class="dates" @click="datePickerModal = true">
            <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
            <span v-if="dateRange.start && dateRange.end"
              >{{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}</span
            >
            <span v-else>Выберите даты проживания</span>
          </v-card>
          <div class="rating">
            <span> Поставьте оценку: </span>
            <v-rating
              v-model="ratingInput"
              color="yellow-darken-3"
              density="comfortable"
              half-increments
            />
          </div>
          <BtnPrimary type="submit" :loading="isLoading" class="mt-6" block>
            {{ reviewToUpdate ? 'Сохранить' : 'Оставить отзыв' }}
          </BtnPrimary>
          <div v-if="serverErrors.length > 0" style="color: red; margin-top: 16px">
            <ul>
              <li v-for="(error, index) in serverErrors" :key="index">
                {{ error }}
              </li>
            </ul>
          </div>
        </v-form>
      </v-card-item>
    </v-card>
  </v-dialog>
  <DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal" />
</template>

<style scoped lang="scss">
  .dates {
    width: 100%;
    background: #f0f3f7 !important;
    border-radius: 12px;
    box-shadow: none !important;
    padding: 12px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    color: #333d46;
  }
  .rating {
    display: flex;
    gap: 16px;
    align-items: center;
    margin-top: 24px;
  }
</style>
