<script setup lang="ts">
import type {
  ICitySearchItem,
  IListingTypeSearchItem
} from '#shared/types/response/search.response'
import useShowListingCount from '~/common/lib/useShowListingCount'

interface Props {
  cities: ICitySearchItem[]
  listingTypes: IListingTypeSearchItem[]
  excludeTypes?: boolean
}

interface Emits {
  (e: 'citySelect', city: ICitySearchItem): void
  (e: 'listingTypeSelect', type: IListingTypeSearchItem): void
}

const props = withDefaults(defineProps<Props>(), { excludeTypes: false })
const emit = defineEmits<Emits>()

const showListingCount = useShowListingCount()
const slide = ref(1)

function onCitySelect(city: ICitySearchItem) {
  emit('citySelect', city)
}

function onListingTypeSelect(type: IListingTypeSearchItem) {
  emit('listingTypeSelect', type)
}
</script>

<template>
  <div>
    <div v-show="slide === 1">
      <h4 class="mt-4">
        Популярные направления
      </h4>
      <div
        v-for="city in cities.slice(0, 6)"
        :key="city.id"
        class="suggestion-card cursor-pointer rounded-lg transition-all duration-200"
        @click="onCitySelect(city)"
      >
        <div class="search-res">
          <UIcon name="i-lucide-search" class="size-5 text-secondary-500" />
          <p>
            {{ city.cityName }}, <span>{{ city.regionName }}</span>
          </p>
          <p v-if="showListingCount" class="ml-auto">
            {{ city.listingsCount }}
          </p>
        </div>
      </div>
      <UButton color="primary" variant="soft" class="mt-2 mb-2" @click="slide = 2">
        Все направления
        <UIcon name="i-lucide-circle-arrow-right" class="size-4 ml-1 inline" />
      </UButton>
      <div v-if="!excludeTypes">
        <h4 class="mt-4">
          Типы жилья
        </h4>
        <div class="flex flex-wrap gap-3">
          <UButton
            v-for="type in listingTypes"
            :key="type.id"
            color="primary"
            variant="outline"
            size="sm"
            class="listing-type-chip"
            @click="onListingTypeSelect(type)"
          >
            {{ type.name }}
          </UButton>
        </div>
      </div>
    </div>

    <div v-show="slide === 2">
      <UButton color="primary" variant="soft" class="mt-2 mb-2" @click="slide = 1">
        <UIcon name="i-lucide-chevron-left" class="size-4 mr-1 inline" />
        Популярные направления
      </UButton>
      <div
        v-for="city in cities"
        :key="city.id"
        class="suggestion-card cursor-pointer rounded-lg transition-all duration-200"
        @click="onCitySelect(city)"
      >
        <div class="search-res">
          <UIcon name="i-lucide-search" class="size-5 text-secondary-500" />
          <p>
            {{ city.cityName }}, <span>{{ city.regionName }}</span>
          </p>
          <p v-if="showListingCount" class="ml-auto">
            {{ city.listingsCount }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  h4 {
    margin-bottom: 16px;
    color: var(--color-secondary-500);
  }

  .suggestion-card {
    &:hover {
      background-color: rgba(112, 89, 255, 0.05);
    }
  }

  .listing-type-chip {
    &:hover {
      background-color: rgba(112, 89, 255, 0.05);
    }
  }

  .search-res {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px;
    margin: 4px 0;
    border-radius: 8px;

    p {
      font-weight: 500;
      font-size: 14px;
    }

    span {
      color: var(--color-secondary-500);
      font-weight: normal;
    }
  }
</style>
