<script setup lang="ts">
import type { IListingItemResponse } from '#shared/types/response/listing.response'
import createEmblaCarouselVue from 'embla-carousel-vue'
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ListingItemSmall from '~/common/ui/listing/ListingItemSmall.vue'

interface ListingGroup {
  id: number
  name: string
  value: string
  listings: IListingItemResponse[]
  totalCount?: number
}

const props = defineProps<{
  allTypesWithListings: ListingGroup[] | null
  typeId: number
  isLoaded: boolean
}>()

const listings = computed(() => {
  if (!props.allTypesWithListings)
    return []
  const type = props.allTypesWithListings.find(t => t.id === props.typeId)
  return type?.listings || []
})

// Уникальный ключ для сохранения позиции этого слайдера
const storageKey = computed(() => `listings-slider-position-${props.typeId}`)

// Флаг для отслеживания готовности к восстановлению позиции
const isReadyToRestore = ref(false)
const restorationAttempts = ref(0)
const maxRestorationAttempts = 3

// ВНИМАНИЕ: вызываем createEmblaCarouselVue СРАЗУ, не в onMounted
const [emblaRef, emblaApi] = createEmblaCarouselVue(
  {
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: true
  },
  [
    WheelGesturesPlugin()
  ]
)

// Функция для проверки доступности sessionStorage (Safari может блокировать в приватном режиме)
function isSessionStorageAvailable() {
  try {
    if (typeof sessionStorage === 'undefined')
      return false
    const test = '__storage_test__'
    sessionStorage.setItem(test, test)
    sessionStorage.removeItem(test)
    return true
  } catch (e) {
    return false
  }
}

// Функция для сохранения текущей позиции с дополнительными проверками для Safari
function saveScrollPosition() {
  if (!emblaApi.value || !import.meta.client || !isSessionStorageAvailable())
    return

  try {
    const scrollProgress = emblaApi.value.scrollProgress()
    const slideIndex = emblaApi.value.selectedScrollSnap()

    // Сохраняем и прогресс, и индекс слайда для большей надежности
    const positionData = {
      progress: scrollProgress,
      slideIndex,
      timestamp: Date.now()
    }

    sessionStorage.setItem(storageKey.value, JSON.stringify(positionData))
  } catch (error) {
    console.warn('Failed to save scroll position:', error)
  }
}

// Функция для восстановления позиции с улучшенной логикой для Safari
function restoreScrollPosition() {
  if (!emblaApi.value || !import.meta.client || !isSessionStorageAvailable())
    return

  try {
    const savedData = sessionStorage.getItem(storageKey.value)
    if (!savedData)
      return

    const positionData = JSON.parse(savedData)
    const { progress, slideIndex, timestamp } = positionData

    // Проверяем, что данные не слишком старые (24 часа)
    if (Date.now() - timestamp > 24 * 60 * 60 * 1000) {
      sessionStorage.removeItem(storageKey.value)
      return
    }

    // Ждем, пока слайдер полностью инициализируется
    const attemptRestore = () => {
      if (!emblaApi.value || restorationAttempts.value >= maxRestorationAttempts)
        return

      const snapList = emblaApi.value.scrollSnapList()
      if (snapList.length === 0) {
        restorationAttempts.value++
        setTimeout(attemptRestore, 200)
        return
      }

      // Используем slideIndex как основной метод, progress как fallback
      if (slideIndex >= 0 && slideIndex < snapList.length) {
        emblaApi.value.scrollTo(slideIndex, false) // false = без анимации
      } else if (progress >= 0 && progress <= 1) {
        const targetSlide = Math.round(progress * (snapList.length - 1))
        emblaApi.value.scrollTo(targetSlide, false)
      }

      isReadyToRestore.value = true
    }

    // Для Safari используем более длительную задержку
    const delay = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
      ? 300
      : 100
    setTimeout(attemptRestore, delay)
  } catch (error) {
    console.warn('Failed to restore scroll position:', error)
  }
}

// Дебаунс функция для сохранения позиции
let saveTimeout: ReturnType<typeof setTimeout> | null = null
function debouncedSavePosition() {
  if (saveTimeout)
    clearTimeout(saveTimeout)
  saveTimeout = setTimeout(saveScrollPosition, 150)
}

function scrollPrev() {
  emblaApi.value?.scrollPrev()
  debouncedSavePosition()
}

function scrollNext() {
  emblaApi.value?.scrollNext()
  debouncedSavePosition()
}

// Отслеживаем изменения в API и настраиваем обработчики
watch(emblaApi, (api) => {
  if (api) {
    // Добавляем обработчики с дебаунсом для Safari
    api.on('scroll', debouncedSavePosition)
    api.on('settle', saveScrollPosition)

    // Дополнительные события для Safari
    api.on('select', saveScrollPosition)
    api.on('resize', () => {
      if (isReadyToRestore.value) {
        setTimeout(restoreScrollPosition, 100)
      }
    })

    // Восстанавливаем позицию после инициализации
    nextTick(() => {
      setTimeout(() => {
        restoreScrollPosition()
      }, 50)
    })
  }
})

// Восстанавливаем позицию когда данные загружены
watch(
  () => props.isLoaded,
  (isLoaded) => {
    if (isLoaded && emblaApi.value) {
      restorationAttempts.value = 0
      nextTick(() => {
        setTimeout(() => {
          restoreScrollPosition()
        }, 100)
      })
    }
  }
)

// Следим за изменениями в списке объявлений
watch(
  () => listings.value.length,
  (newLength, oldLength) => {
    if (newLength > 0 && newLength !== oldLength && emblaApi.value) {
      restorationAttempts.value = 0
      setTimeout(() => {
        restoreScrollPosition()
      }, 200)
    }
  }
)

onMounted(() => {
  // Восстанавливаем позицию при монтировании компонента
  if (emblaApi.value) {
    setTimeout(() => {
      restoreScrollPosition()
    }, 100)
  }
})

onBeforeUnmount(() => {
  // Сохраняем позицию перед размонтированием
  saveScrollPosition()

  // Очищаем таймауты
  if (saveTimeout)
    clearTimeout(saveTimeout)

  // Очищаем обработчики событий
  if (emblaApi.value) {
    emblaApi.value.off('scroll', debouncedSavePosition)
    emblaApi.value.off('settle', saveScrollPosition)
    emblaApi.value.off('select', saveScrollPosition)
  }
})

// Обработчик для события beforeunload (когда пользователь покидает страницу)
if (import.meta.client) {
  window.addEventListener('beforeunload', saveScrollPosition)

  // Очищаем обработчик при размонтировании
  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', saveScrollPosition)
  })
}
</script>

<template>
  <div class="embla">
    <div ref="emblaRef" class="embla__viewport">
      <div class="embla__container">
        <template v-if="!props.isLoaded">
          <div v-for="n in 5" :key="`skeleton-${n}`" class="embla__slide">
            <div class="w-[280px]">
              <USkeleton class="h-[170px] w-full rounded-2xl" />
              <div class="mt-2">
                <USkeleton class="mb-2 h-6 w-4/5 rounded-md" />
                <div class="mt-1 mb-4 flex items-center gap-1 -ml-1">
                  <USkeleton class="size-5 shrink-0 rounded-full" />
                  <USkeleton class="h-5 w-2/3 rounded-md" />
                </div>
                <div class="mb-2 flex h-6 items-center gap-0.5">
                  <USkeleton class="h-6 w-24 rounded-md" />
                  <USkeleton class="size-6 shrink-0 rounded-full" />
                  <USkeleton class="h-6 w-16 rounded-md" />
                </div>
              </div>
            </div>
          </div>
        </template>

        <template v-else>
          <div
            v-for="listing of listings"
            :key="listing.id"
            class="embla__slide"
            @click="debouncedSavePosition"
          >
            <ListingItemSmall class="listings-swiper__listing" :listing="listing" mobile />
          </div>
        </template>
      </div>
    </div>
  </div>

  <div class="listings-swiper__footer">
    <div class="btns">
      <UButton color="neutral" variant="soft" aria-label="Влево" @click="scrollPrev">
        <UIcon name="i-lucide-arrow-left" class="size-5" />
      </UButton>
      <UButton color="neutral" variant="soft" aria-label="Вправо" @click="scrollNext">
        <UIcon name="i-lucide-arrow-right" class="size-5" />
      </UButton>
    </div>
    <div class="footer__action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped lang="scss">
  .embla {
    overflow: hidden;
    position: relative;
  }

  .embla__viewport {
    overflow: hidden;
    width: 100%;
  }

  .embla__container {
    display: flex;
    gap: 16px;
  }

  .embla__slide {
    flex: 0 0 auto;
    width: fit-content;
    display: flex;
    justify-content: center;
    align-items: center;
    //padding-bottom: 16px;
  }

  .listings-swiper__footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
    margin-top: 16px;
  }

  .btns {
    display: flex;
    align-items: center;
    gap: 16px;
  }
</style>
