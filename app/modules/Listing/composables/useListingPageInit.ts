import useListingPage from "~/modules/Listing/composables/useListingPage";
import useGallery from "~/modules/Listing/composables/useGallery";

interface UseListingPageInitParams {
  target: "page" | "modal";
  listingId?: number;
  listingCID?: string;
  listingType: "REGULAR" | "ALEAN";
}

interface UseListingPageInitReturn {
  // Loading states
  isLoading: Ref<boolean>;
  error: Ref<any>;
  mapLoaded: Ref<boolean>;

  // Data
  dates: any;
  access: any;
  shouldLoadAdminPanel: ComputedRef<boolean>;
  listing?: any;
  aleanListing?: any;
  mainListingData?: any;
  listingBookingInfo: any;
  dateModal: any;

  // Gallery
  galleyThumbsModalIsOpen: Ref<boolean>;
  isMobileOrTablet: ComputedRef<boolean>;

  // Methods
  initializePage: () => Promise<void>;
  handlePageInit:() => Promise<void>;

  // Async components
  ListingAdminPanel: any;
  VideoUploader?: any;
  ListingVideoPlayer?: any;
}

export default function useListingPageInit(
  params: UseListingPageInitParams,
): UseListingPageInitReturn {
  const { galleyThumbsModalIsOpen } = useGallery();
  const { isMobileOrTablet } = useDevice();

  // Use the unified listing page composable
  const listingPageComposable = useListingPage({
    target: params.target,
    ...(params.listingId && { listingId: params.listingId }),
    ...(params.listingCID && { listingCID: params.listingCID }),
    listingType: params.listingType,
  });

  const {
    isLoading,
    error,
    mapLoaded,
    dates,
    access,
    shouldLoadAdminPanel,
    initializePage,
    listingBookingInfo,
    dateModal,
  } = listingPageComposable;

  // Define async components based on listing type
  const ListingAdminPanel = defineAsyncComponent(
    () => import("@/modules/Admin/Listing/components/ListingAdminPanel.vue"),
  );

  let VideoUploader, ListingVideoPlayer;

  if (params.listingType === "REGULAR") {
    VideoUploader = defineAsyncComponent(
      () => import("~/modules/Admin/Listing/components/VideoUploader.vue"),
    );

    ListingVideoPlayer = defineAsyncComponent(
      () =>
        import(
          "~/modules/Listing/components/ListingPage/ListingVideoPlayer.vue"
        ),
    );
  }

  // Handle page initialization based on target
  const handlePageInit = async () => {
    if (params.target === "page") {
      // Server-side initialization with error handling
      try {
        await initializePage();
      } catch (err: any) {
        console.error('Ошибка при инициализации страницы:', err);
        
        // Проверяем тип ошибки и статус код
        if (err.message === "Объект не найден" || 
            err.statusCode === 404 || 
            err.status === 404) {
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
        } catch (error: any) {
            console.error('Ошибка при инициализации страницы:', error);
            // Устанавливаем ошибку в состояние вместо выбрасывания
            error.value = error;
        }
      });
    }
  };

  const returnObject: any = {
    // Loading states
    isLoading,
    error,
    mapLoaded,

    // Data
    dates,
    access,
    shouldLoadAdminPanel,
    listingBookingInfo,
    dateModal,
    handlePageInit,
    // Gallery
    galleyThumbsModalIsOpen,
    isMobileOrTablet,

    // Methods
    initializePage,

    // Async components
    ListingAdminPanel,
  };

  // Add type-specific data
  if (params.listingType === "REGULAR") {
    returnObject.listing = listingPageComposable.listing;
    if (VideoUploader) returnObject.VideoUploader = VideoUploader;
    if (ListingVideoPlayer)
      returnObject.ListingVideoPlayer = ListingVideoPlayer;
  } else if (params.listingType === "ALEAN") {
    returnObject.aleanListing = listingPageComposable.aleanListing;
    returnObject.mainListingData = listingPageComposable.mainListingData;
  }

  return returnObject;
}
