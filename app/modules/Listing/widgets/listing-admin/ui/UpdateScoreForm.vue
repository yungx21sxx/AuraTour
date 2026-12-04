<script setup lang="ts">
import type { ListingPositionResponse } from '#shared/types/response/listing-position.response'
import { reactive } from 'vue'
import { apiFetch } from '~/common/api/client'
import useListing from '~/modules/Listing/entities/listing/model/useListing'
import PositionScopeCard from './PositionScopeCard.vue'

interface ScopeState {
  position: number | null
  currentPosition: number | null
  totalListings: number | null
  neighbors: ListingPositionResponse['neighbors'] | null
  previewPosition: number | null
  previewLoading: boolean
  saveLoading: boolean
  previewError: boolean
  saveError: boolean
  saved: boolean
}

type PositionScope = 'catalog' | 'city'

const listingState = useListing()
const catalog = reactive<ScopeState>(emptyScope())
const city = reactive<ScopeState>(emptyScope())
const previewTimers: Record<PositionScope, ReturnType<typeof setTimeout> | null> = {
  catalog: null,
  city: null
}

function emptyScope(): ScopeState {
  return {
    position: null,
    currentPosition: null,
    totalListings: null,
    neighbors: null,
    previewPosition: null,
    previewLoading: false,
    saveLoading: false,
    previewError: false,
    saveError: false,
    saved: false
  }
}

function scopeState(scope: PositionScope) {
  return scope === 'catalog'
    ? catalog
    : city
}

function listingId() {
  return listingState.mainListingData.value?.id ?? null
}

function endpoint(scope: PositionScope, action: 'preview' | 'save') {
  const id = listingId()
  if (scope === 'catalog') {
    return action === 'preview'
      ? `/api/listing/${id}/listing-position`
      : `/api/listing/${id}/update-score`
  }

  return action === 'preview'
    ? `/api/listing/${id}/city-position-preview`
    : `/api/listing/${id}/update-city-position`
}

function isPositionInRange(state: ScopeState, value: number | null) {
  return Number.isInteger(value)
    && value !== null
    && value >= 1
    && value <= (state.totalListings ?? 0)
}

async function loadPreview(scope: PositionScope, requestedPosition: number | null) {
  const id = listingId()
  const state = scopeState(scope)
  if (!id)
    return null

  state.previewLoading = true
  state.previewError = false

  try {
    const result = await apiFetch<ListingPositionResponse>(endpoint(scope, 'preview'), {
      method: 'POST',
      body: requestedPosition === null
        ? {}
        : { position: requestedPosition }
    })
    state.totalListings = result.totalListings
    state.previewPosition = result.position
    state.neighbors = result.neighbors
    return result
  } catch (error) {
    console.error('Ошибка при получении позиции:', error)
    state.previewError = true
    state.neighbors = null
    return null
  } finally {
    state.previewLoading = false
  }
}

function onPositionInput(scope: PositionScope, value: number | string | null) {
  const state = scopeState(scope)
  const nextPosition = typeof value === 'number'
    ? value
    : value === null || value === ''
      ? null
      : Number(value)
  state.position = Number.isInteger(nextPosition)
    ? nextPosition
    : null
  state.saved = false

  if (previewTimers[scope])
    clearTimeout(previewTimers[scope])
  if (!isPositionInRange(state, state.position)) {
    state.neighbors = null
    return
  }

  previewTimers[scope] = setTimeout(() => {
    void loadPreview(scope, state.position)
  }, 300)
}

async function resetPosition(scope: PositionScope) {
  const state = scopeState(scope)
  state.position = state.currentPosition
  state.saved = false
  await loadPreview(scope, state.currentPosition)
}

async function savePosition(scope: PositionScope) {
  const state = scopeState(scope)
  const id = listingId()
  if (!id || !isPositionInRange(state, state.position) || state.position === null)
    return

  state.saveLoading = true
  state.saveError = false

  try {
    const result = await apiFetch<ListingPositionResponse>(endpoint(scope, 'save'), {
      method: 'POST',
      body: { position: state.position }
    })
    state.currentPosition = result.position
    state.position = result.position
    state.totalListings = result.totalListings
    state.previewPosition = result.position
    state.neighbors = result.neighbors
    state.saved = true
  } catch (error) {
    console.error('Ошибка при сохранении позиции:', error)
    state.saveError = true
  } finally {
    state.saveLoading = false
  }
}

function cardProps(scope: PositionScope) {
  const state = scopeState(scope)
  return {
    position: state.position,
    currentPosition: state.currentPosition,
    totalListings: state.totalListings,
    neighbors: state.previewPosition === state.position
      ? state.neighbors
      : null,
    previewLoading: state.previewLoading,
    saveLoading: state.saveLoading,
    previewError: state.previewError,
    saveError: state.saveError,
    saved: state.saved,
    changed: state.position !== null && state.position !== state.currentPosition,
    valid: isPositionInRange(state, state.position)
  }
}

onMounted(async () => {
  const catalogResult = await loadPreview('catalog', null)
  if (catalogResult) {
    catalog.currentPosition = catalogResult.position
    catalog.position = catalogResult.position
  }

  const cityResult = await loadPreview('city', null)
  if (cityResult) {
    city.currentPosition = cityResult.position
    city.position = cityResult.position
  }
})

onBeforeUnmount(() => {
  if (previewTimers.catalog)
    clearTimeout(previewTimers.catalog)
  if (previewTimers.city)
    clearTimeout(previewTimers.city)
})
</script>

<template>
  <div >
    <div>
      <div class="mb-6">
        <div class="text-xs font-medium uppercase tracking-wider text-slate-500">
          Управление каталогом
        </div>
        <h3 class="text-2xl font-bold text-slate-900">
          Позиция объекта
        </h3>
        <p class="mt-2 text-sm text-slate-500">
          Укажите место в общем каталоге и в каталоге города. 1 — первое место.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PositionScopeCard
          title="Общий каталог"
          description="Это место используется в общем каталоге, на страницах типов и в турах."
          v-bind="cardProps('catalog')"
          @update:position="onPositionInput('catalog', $event)"
          @save="savePosition('catalog')"
          @reset="resetPosition('catalog')"
        />
        <PositionScopeCard
          title="Каталог города"
          description="Это место используется на странице города без фильтра по типу жилья."
          v-bind="cardProps('city')"
          @update:position="onPositionInput('city', $event)"
          @save="savePosition('city')"
          @reset="resetPosition('city')"
        />
      </div>
    </div>
  </div>
</template>
