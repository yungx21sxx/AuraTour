import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import useListing from '~/modules/Listing/composables/useListing';

interface ListingModalData {
  listingId: number | null;
  listingCID?: string;
  source: 'MANUAL' | 'ALEAN';
}

export default function useListingModal() {
  const router = useRouter();
  const route = useRoute();
  const { clearListingData } = useListing();

  const isOpen = useState('is-listing-modal-open', () => false);
  const modalData = useState<ListingModalData>('modalListingData', () => ({
    listingId: null,
    listingCID: undefined,
    source: 'MANUAL',
  }));

  // Храним предыдущий URL чтобы потом восстановить
  const previousUrl = useState<string | null>('listing-modal-previous-url', () => null);

  const openModal = (params: {
    listingId: number;
    listingCID?: string;
    source: 'MANUAL' | 'ALEAN';
  }) => {
    modalData.value = {
      listingId: params.listingId,
      listingCID: params.listingCID,
      source: params.source,
    };

    // сохраняем URL, с которого открыли
    if (!previousUrl.value) {
      previousUrl.value = window.location.pathname + window.location.search;
    }

    // Меняем URL вручную, не перезагружая страницу
    const newPath =
      params.source === 'ALEAN' && params.listingCID
        ? `/hotel/${params.listingCID}`
        : `/listing/${params.listingId}`;

    window.history.pushState({ modalOpen: true }, '', newPath);

    isOpen.value = true;
  };

  const closeModal = () => {
    isOpen.value = false;

    // Возвращаемся к предыдущему URL
    if (previousUrl.value) {
      window.history.pushState({}, '', previousUrl.value);
      previousUrl.value = null;
    }
  };

  const handlePopState = () => {
    if (isOpen.value) {
      // Закрываем модалку, если был переход назад
      closeModal();
    }
  };

  watch(isOpen, (newValue) => {
    if (!newValue) {
      setTimeout(() => {
        if (!isOpen.value) {
          modalData.value = {
            listingId: null,
            listingCID: undefined,
            source: 'MANUAL',
          };
          clearListingData();
          clearNuxtData('listing-bookings');
        }
      }, 300);
    }
  });

  onMounted(() => {
    window.addEventListener('popstate', handlePopState);

    // При загрузке на /listing/:id или /hotel/:cid → НЕ открываем модалку, потому что Nuxt рендерит полную страницу
    // Но если ты ХОЧЕШЬ чтобы даже при такой загрузке открывалась именно модалка — можно форсировать:
    // Пример:
    /*
    const path = route.path
    if (path.startsWith('/listing/')) {
      const id = Number(path.split('/')[2])
      if (!isNaN(id)) {
        openModal({ listingId: id, source: 'MANUAL' })
      }
    }
    if (path.startsWith('/hotel/')) {
      const cid = path.split('/')[2]
      openModal({ listingId: 0, listingCID: cid, source: 'ALEAN' })
    }
    */
  });

  onBeforeUnmount(() => {
    window.removeEventListener('popstate', handlePopState);
  });

  const currentListingId = computed(() => modalData.value.listingId);
  const currentListingCID = computed(() => modalData.value.listingCID);
  const currentSource = computed(() => modalData.value.source);

  return {
    isOpen,
    currentListingId,
    currentListingCID,
    currentSource,
    openModal,
    closeModal,
  };
}
