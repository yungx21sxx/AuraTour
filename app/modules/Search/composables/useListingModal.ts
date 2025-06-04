import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import useListing from '~/modules/Listing/composables/useListing'

interface ListingModalData {
  listingId: number | null
  listingCID?: string
  source: 'MANUAL' | 'ALEAN'
}

const isOpen = ref(false)
const modalData = ref<ListingModalData>({
  listingId: null,
  listingCID: undefined,
  source: 'MANUAL'
})

export default function useListingModal() {
  const { clearListingData } = useListing()
  
  const openModal = (params: {
    listingId: number
    listingCID?: string
    source: 'MANUAL' | 'ALEAN'
  }) => {
    modalData.value = {
      listingId: params.listingId,
      listingCID: params.listingCID,
      source: params.source
    }
    isOpen.value = true
    
    // Добавляем состояние в историю браузера для обработки кнопки "назад"
    if (typeof window !== 'undefined') {
      window.history.pushState({ modalOpen: true }, '', window.location.href)
    }
  }

  const closeModal = () => {
    isOpen.value = false
  }
  
  // Обработчик кнопки "назад" браузера
  const handlePopState = (event: PopStateEvent) => {
    if (isOpen.value) {
      closeModal()
    }
  }

  const currentListingId = computed(() => modalData.value.listingId)
  const currentListingCID = computed(() => modalData.value.listingCID)
  const currentSource = computed(() => modalData.value.source)

  // Отслеживаем закрытие модалки для автоматической очистки
  watch(isOpen, (newValue) => {
    if (!newValue) {
      // Небольшая задержка перед очисткой данных для плавной анимации закрытия
      setTimeout(() => {
        if (!isOpen.value) {
          modalData.value = {
            listingId: null,
            listingCID: undefined,
            source: 'MANUAL'
          }
          // Очищаем данные листинга для освобождения памяти
          clearListingData()
        }
      }, 300)
    }
  })

  // Добавляем и удаляем слушатель события popstate
  onMounted(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', handlePopState)
    }
  })

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', handlePopState)
    }
  })

  return {
    isOpen,
    currentListingId,
    currentListingCID,
    currentSource,
    openModal,
    closeModal
  }
}