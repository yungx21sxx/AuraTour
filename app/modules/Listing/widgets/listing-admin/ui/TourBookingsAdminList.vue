<script setup lang="ts">
      import type { AleanTourBookingAdminListItem } from '#shared/types/response/alean-tour-booking-admin.response';
  import TourAdminCard from '~/modules/Admin/Tour/components/TourAdminCard.vue';

  const props = defineProps<{
    tours: AleanTourBookingAdminListItem[];
  }>();

  const currentPage = ref(1);
  const itemsPerPage = 6;

  const totalPages = computed(() => Math.max(1, Math.ceil(props.tours.length / itemsPerPage)));

  const paginatedTours = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage;
    return props.tours.slice(start, start + itemsPerPage);
  });

  watch(
    () => props.tours.length,
    () => {
      currentPage.value = 1;
    },
  );

  function goToPage(page: number) {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page;
    }
  }
</script>

<template>
  <div class="mt-4">
    <UAlert
      v-if="tours.length === 0"
      color="info"
      variant="subtle"
      description="Заявок на туры пока нет"
    />

    <template v-else>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <TourAdminCard v-for="tour in paginatedTours" :key="tour.id" :tour="tour" />
      </div>

      <div v-if="totalPages > 1" class="mt-6 flex items-center justify-center gap-3">
        <UButton
          variant="ghost"
          color="neutral"
          square
          :disabled="currentPage <= 1"
          @click="goToPage(currentPage - 1)"
        >
          <UIcon name="i-lucide-chevron-left" class="size-[22px]" />
        </UButton>
        <span class="text-sm text-secondary-500">{{ currentPage }} / {{ totalPages }}</span>
        <UButton
          variant="ghost"
          color="neutral"
          square
          :disabled="currentPage >= totalPages"
          @click="goToPage(currentPage + 1)"
        >
          <UIcon name="i-lucide-chevron-right" class="size-[22px]" />
        </UButton>
      </div>
    </template>
  </div>
</template>