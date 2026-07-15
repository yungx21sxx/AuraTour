<script setup lang="ts">
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import ContentTree from '~/modules/Listing/widgets/alean-listing/ui/ContentTree.vue';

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
      // Условие: больше 6 строк текста (примерно 6 * line-height)
      isTruncatable.value = el.scrollHeight > 120;
    }
  }
</script>

<template>
  <div v-if="currentListing" class="info mt-8 mb-8">
    <h2 class="info__title">Описание</h2>

    <div
      ref="descriptionRef"
      class="info__text text-md3-onSurfaceVariant mb-6 mt-4"
      :class="{ 'info__text--collapsed': !showFull }"
      v-html="currentListing.DescriptionHTML"
    ></div>

    <button v-if="isTruncatable" class="read-more-button text-md3-primary mb-4" @click="toggle">
      {{ showFull ? 'Скрыть' : 'Показать ещё' }}
    </button>
    <v-expansion-panels multiple>
      <v-expansion-panel v-if="currentListing.MealList">
        <v-expansion-panel-title>
          <h3>Питание в отеле</h3>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <div v-if="currentListing.MealList" class="price-kind-list">
            <div
              v-for="(item, index) in currentListing.MealList"
              :key="`${item.System || 'system'}-${item.Period || 'period'}-${index}`"
              class="price-kind-card"
            >
              <div v-if="item.Period" class="price-kind-field">
                <strong>Период:</strong> {{ item.Period }}
              </div>
              <div v-if="item.System" class="price-kind-field">
                <strong>Питание:</strong> {{ item.System }}
              </div>
              <div v-if="item.Kind && item.Kind !== '-'" class="price-kind-field">
                <strong>Тип питания:</strong> {{ item.Kind }}
              </div>
              <div v-if="item.Description" class="price-kind-field">
                <strong>Описание:</strong>
                <div class="price-kind-description">
                  {{ item.Description }}
                </div>
              </div>
            </div>
          </div>
          <div v-else class="no-prices">Информация о тарифах отсутствует</div>
        </v-expansion-panel-text>
      </v-expansion-panel>
      <v-expansion-panel>
        <v-expansion-panel-title>
          <h3>В стоимость входит</h3>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <div class="ml-4" v-html="currentListing.PriceIncludes"></div>
        </v-expansion-panel-text>
      </v-expansion-panel>
      <v-expansion-panel>
        <v-expansion-panel-title>
          <h3>Услуги</h3>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <div class="ml-4" v-html="currentListing.ExtraCharged" />
        </v-expansion-panel-text>
      </v-expansion-panel>
      <v-expansion-panel v-if="currentListing.InfrastructureObjectList">
        <v-expansion-panel-title>
          <h3>Инфраструктура</h3>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <ContentTree :list="currentListing.InfrastructureObjectList" />
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>

<style scoped lang="scss">
  .info__chips {
    @apply my-4 flex flex-wrap gap-3;
  }

  .info__text > * {
    text-align: left !important;
  }

  .chip {
    @apply flex items-center gap-2 px-3 py-1.5 rounded-full text-md3-onSurface text-sm border
	border-md3-outline bg-transparent;
    border: 1px solid #4f525a;
  }

  .info__text--collapsed {
    max-height: 200px;
    overflow: hidden;
    position: relative;
    mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
  }

  .read-more-button {
    background: none;
    border: none;
    cursor: pointer;
    font-weight: 500;
    padding: 0;
  }
</style>
