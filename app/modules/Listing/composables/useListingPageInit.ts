import useGallery from '~/modules/Listing/composables/useGallery';
import useListingPage from '~/modules/Listing/composables/useListingPage';

interface UseListingPageInitParams {
  target: 'page' | 'modal';
  listingId?: number;
  listingCID?: string;
  listingType: 'REGULAR' | 'ALEAN';
}

export default function useListingPageInit(params: UseListingPageInitParams) {
  const { galleyThumbsModalIsOpen, currentPhoto } = useGallery();
  const { isMobileOrTablet } = useDevice();
  const getErrorInfo = (value: unknown) => {
    if (!value || typeof value !== 'object') {
      return null;
    }

    return value as {
      message?: string;
      statusCode?: number;
      status?: number;
    };
  };

  const {
    isLoading,
    error,
    mapLoaded,
    aleanListing,
    listing,
    access,
    shouldLoadAdminPanel,
    initializePage,
    booking,
    bookingInfo,
  } = useListingPage({
    target: params.target,
    ...(params.listingId && { listingId: params.listingId }),
    ...(params.listingCID && { listingCID: params.listingCID }),
    listingType: params.listingType,
  });

  // Handle page initialization based on target
  const handlePageInit = async () => {
    if (params.target === 'page') {
      // Server-side initialization with error handling
      try {
        await initializePage();
      } catch (err: unknown) {
        console.error('Ошибка при инициализации страницы:', err);
        const errorInfo = getErrorInfo(err);

        // Проверяем тип ошибки и статус код
        if (
          errorInfo?.message === 'Объект не найден' ||
          errorInfo?.statusCode === 404 ||
          errorInfo?.status === 404
        ) {
          // Просто перебрасываем ошибку, createError будет вызван в компоненте
          throw err;
        }

        // Для других ошибок также перебрасываем
        throw err;
      }
    } else {
      // Client-side initialization
      onMounted(async () => {
        try {
          await initializePage();
        } catch (caughtError: unknown) {
          console.error('Ошибка при инициализации страницы:', caughtError);
          // Устанавливаем ошибку в состояние вместо выбрасывания
          error.value = caughtError instanceof Error ? caughtError : new Error('Ошибка загрузки');
        }
      });
    }
  };
  return {
    // Loading states
    isLoading,
    error,
    mapLoaded,

    // Data
    access,
    shouldLoadAdminPanel,
    booking,
    bookingInfo,
    handlePageInit,
    // Gallery
    galleyThumbsModalIsOpen,
    isMobileOrTablet,

    // Methods
    initializePage,
    currentPhoto,
    // Async components
    aleanListing,
    listing,
  };
}
