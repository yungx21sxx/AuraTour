<script setup lang="ts">
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import ContentTree from '~/modules/Listing/widgets/alean-listing/ui/ContentTree.vue';
  import VTitle from '~/common/ui/base/VTitle.vue';

  const { aleanListing } = useListing();

  const showFull = ref(false);
  const isTruncatable = ref(false);
  const descriptionRef = ref<HTMLElement | null>(null);
  const currentListing = computed(() => aleanListing.value);

  const toggle = () => {
    showFull.value = !showFull.value;
  };

  onMounted(() => {
    checkHeight();
  });

  watch(
    () => currentListing.value?.DescriptionHTML ?? '',
    () => {
      showFull.value = false;
      nextTick(checkHeight);
    },
  );

  function checkHeight() {
    const el = descriptionRef.value;
    if (el) {
      isTruncatable.value = el.scrollHeight > 120;
    }
  }

  const accordionItems = computed(() => {
    const listing = currentListing.value;
    if (!listing) return [];

    const items = [];

    if (listing.MealList) {
      items.push({
        label: 'Питание в отеле',
        icon: 'i-lucide-utensils',
        value: 'meals',
        slot: 'meals',
      });
    }

    items.push(
      {
        label: 'В стоимость входит',
        icon: 'i-lucide-circle-check',
        value: 'includes',
        slot: 'includes',
      },
      {
        label: 'Услуги',
        icon: 'i-lucide-concierge-bell',
        value: 'services',
        slot: 'services',
      },
    );

    if (listing.InfrastructureObjectList) {
      items.push({
        label: 'Инфраструктура',
        icon: 'i-lucide-landmark',
        value: 'infrastructure',
        slot: 'infrastructure',
      });
    }

    return items;
  });
</script>

<template>
  <div v-if="currentListing" class="info mt-8 mb-8">
    <VTitle align="left" title="Описание" />

    <div
      ref="descriptionRef"
      class="info__text text-secondary-500 mb-6 mt-4"
      :class="{ 'info__text--collapsed': !showFull }"
      v-html="currentListing.DescriptionHTML"
    />

    <button v-if="isTruncatable" class="read-more-button text-primary-700 mb-4" @click="toggle">
      {{ showFull ? 'Скрыть' : 'Показать ещё' }}
    </button>

    <UAccordion
      type="multiple"
      :items="accordionItems"
      :ui="{
        root: 'flex flex-col gap-2',
        item: 'rounded-xl border border-neutral-200 bg-neutral-50 last:border-b',
        trigger: 'px-4 py-3.5 text-base font-semibold text-secondary-900',
        leadingIcon: 'size-5 text-primary-700',
        trailingIcon: 'size-5 text-secondary-500',
        body: 'border-t border-neutral-200 px-4 pb-4 pt-3 text-sm text-secondary-700',
      }"
    >
      <template #meals-body>
        <div v-if="currentListing.MealList?.length" class="flex flex-col">
          <div
            v-for="(item, index) in currentListing.MealList"
            :key="`${item.System || 'system'}-${item.Period || 'period'}-${index}`"
            class="border-b border-neutral-200 py-3 last:border-b-0 last:pb-0 first:pt-0"
          >
            <p v-if="item.Period" class="m-0">
              <span class="text-secondary-500">Период.</span> {{ item.Period }}
            </p>
            <p v-if="item.System" class="m-0 mt-1">
              <span class="text-secondary-500">Питание.</span> {{ item.System }}
            </p>
            <p v-if="item.Kind && item.Kind !== '-'" class="m-0 mt-1">
              <span class="text-secondary-500">Тип.</span> {{ item.Kind }}
            </p>
            <p v-if="item.Description" class="m-0 mt-1 whitespace-pre-line">
              {{ item.Description }}
            </p>
          </div>
        </div>
        <p v-else class="m-0 text-secondary-500">Информация о питании отсутствует</p>
      </template>

      <template #includes-body>
        <div class="info__html" v-html="currentListing.PriceIncludes" />
      </template>

      <template #services-body>
        <div class="info__html" v-html="currentListing.ExtraCharged" />
      </template>

      <template #infrastructure-body>
        <ContentTree :list="currentListing.InfrastructureObjectList" />
      </template>
    </UAccordion>
  </div>
</template>

<style scoped lang="scss">
  .info__chips {
    margin-top: 1rem;
    margin-bottom: 1rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .info__text > * {
    text-align: left !important;
  }

  .chip {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    border-radius: 9999px;
    padding: 0.25rem 0.75rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
    color: var(--color-secondary-500);
  }

  .info__html :deep(ul) {
    margin: 0;
    padding-left: 1.25rem;
  }

  .info__html :deep(p) {
    margin: 0 0 0.5rem;
  }
</style>