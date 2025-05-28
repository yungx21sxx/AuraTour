<script setup lang="ts">
import {
   mdiCalendarMonthOutline,
   mdiMagnify,
   mdiAccountOutline,
   mdiMinus,
   mdiPlus,
   mdiTuneVariant,
   mdiArrowRightCircleOutline
} from "@mdi/js";
import useBooking from "~/modules/Booking/composables/useBooking";
import useCatalog from "~/modules/Search/composables/useCatalog";
import type {IQueryBooking} from "~/modules/Booking/types/query.types";
import type {FiltersDTO} from "~/modules/Search/types/dto.types";
import useFilters from "~/modules/Search/composables/useFilters";
import BookingSearchLocation from "~/modules/Booking/components/BookingSearchLocation.vue";
import BookingSetDate from "~/modules/Booking/components/BookingSetDate.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
import useMapCatalog from "~/modules/Search/composables/useMapCatalog";
import SetGuestSelector from "~/modules/Common/Booking/SetGuestSelector.vue";

const {light} = defineProps({
   light: {
      type: Boolean,
      required: false,
      default: false
   }
})

const {
   peopleCount,
   bookingModals,
   describedGroup,
   openLocationModal,
   openSetDateModal,
   beautifyDate,
   getBookingQueryLinkParameters,
   parseBookingRouteQuery
} = useBooking();

const {getRedirectPath, debouncedRefreshListingList, createBookingDTO} = useCatalog();
const {parseQueryParams, filtersModalIsOpen, fetchBookingFilters, chosenFilters, filtersInitData} = useFilters();
const {chosenCity} = useSearch();

const route = useRoute()

const dates = computed(() => {
   const {from, to} = bookingModals.value.date
   return {from, to}
})
const citySlug = computed(() => bookingModals.value.location.slug)

const guestSetMenuIsOpen = ref(false);
const guestSetMenuMobileIsOpen = ref(false);


watch(citySlug, async () => {
   const filtersQueryParameters: FiltersDTO = parseQueryParams(route.query);
   await navigateTo({
      path: getRedirectPath(citySlug.value),
      query: {
         ...getBookingQueryLinkParameters.value,
         ...filtersQueryParameters
      }
   }, {
      external: true
   })
})


watch(getBookingQueryLinkParameters, async () => {
   const filtersQueryParameters: FiltersDTO = parseQueryParams(route.query);
   await navigateTo({
      path: getRedirectPath(),
      query: {
         ...getBookingQueryLinkParameters.value,
         ...filtersQueryParameters
      }
   })
   const query = {...route.query};
   const bookingParameters: IQueryBooking = parseBookingRouteQuery(query);
   const citySlug = route.params.citySlug as string || null;
   const typeSlug = route.params.typeSlug as string || null;
   createBookingDTO(bookingParameters, citySlug);
   await fetchBookingFilters(bookingParameters, chosenCity.value ? chosenCity.value.id : null);
   const {priceFrom, priceTo} = filtersInitData.value;
   chosenFilters.value.priceRange = [priceFrom, priceTo];
   debouncedRefreshListingList();
   const {mapCatalogIsOpen, mapModalIsOpen} = useMapCatalog();
   if (mapCatalogIsOpen.value || mapModalIsOpen.value) {
      await refreshNuxtData('map-listings-list');
   }
}, {
   deep: true,
})

const scrollBottom = () => window.scrollBy(0, 140);

</script>

<template>
   <form aria-label="Основной поиск жилья" :class="['booking', {
		'light': light
	}]">
      <div class="booking__mobile">
         <div class="search__bar">
            <v-card class="booking__location" :ripple="{ class: 'ripple-color' }" aria-label="Выберите курорт"
                    @click="openLocationModal">
               <v-icon :icon="mdiMagnify"></v-icon>
               <span v-if="!chosenCity">Выберите курорт</span>
               <div v-else>
                  <span>{{ chosenCity.cityName }}</span>
               </div>
            </v-card>
         </div>
         <div class="search__chips">
            <div class="search__chips-wrapper">
               <v-chip aria-label="Выберите dates" :variant="'outlined'" :color="light ? '#fff' : ''" size="large"
                       :prepend-icon="mdiCalendarMonthOutline" @click="openSetDateModal" v-if="dates.from && dates.to">
                  {{ beautifyDate(dates.from) }} - {{ beautifyDate(dates.to) }}
               </v-chip>
               <v-chip aria-label="Выберите dates" :variant="'outlined'" :color="light ? '#fff' : ''" size="large"
                       :prepend-icon="mdiCalendarMonthOutline" @click="openSetDateModal" v-else>
                  Выбрать даты
               </v-chip>
               <SetGuestSelector variant="chip" v-model:peaple-count="peopleCount" :chip-light="light"/>
               <v-chip aria-label="filters" color="primary" size="large" variant="flat" :prepend-icon="mdiTuneVariant"
                       class="search__filter-chip" @click="filtersModalIsOpen = true">Фильтры
               </v-chip>
            </div>
            <BtnPrimary :prepend-icon="mdiTuneVariant" class="search__filter-btn" @click="filtersModalIsOpen = true">
               Фильтры
               жилья
            </BtnPrimary>
         </div>

      </div>
      <div class="booking__desktop bg-md3-surface">
         <v-card aria-label="Выберите dates" class="booking__input booking__input_first booking__location"
                 @click="openLocationModal">
            <v-icon :icon="mdiMagnify"></v-icon>
            <span v-if="!chosenCity">Выберите курорт</span>
            <div v-else>
               <span>{{ chosenCity.cityName }}</span>
            </div>
         </v-card>
         <div :class="['booking__date']">
            <v-card aria-label="Выберите dates" class="booking__input" :ripple="{ class: 'ripple-color' }"
                    @click="openSetDateModal">
               <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
               <span v-if="!dates.from">Заезд</span>
               <span v-else>{{ beautifyDate(dates.from) }}</span>
            </v-card>
            <v-card aria-label="Выберите dates" class="booking__input" :ripple="{ class: 'ripple-color' }"
                    @click="openSetDateModal">
               <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
               <span v-if="!dates.to">Выезд</span>
               <span v-else>{{ beautifyDate(dates.to) }}</span>
            </v-card>
         </div>
         <SetGuestSelector
            v-model:peaple-count="peopleCount"
         />
<!--         <v-menu :close-on-content-click="false" v-model="guestSetMenuIsOpen">-->
<!--            <template v-slot:activator="{ props }">-->
<!--               <v-card aria-label="Выберите dates" class="booking__input booking__input_people" v-bind="props"-->
<!--                       :ripple="{ class: 'ripple-color' }">-->
<!--                  <v-icon :icon="mdiAccountOutline"></v-icon>-->
<!--                  <span>{{ describedGroup }}</span>-->
<!--               </v-card>-->
<!--            </template>-->
<!--            <v-card>-->
<!--               <v-card-item>-->
<!--                  <div class="amount">-->
<!--                     <div class="amount__info">-->
<!--                        <strong class="amount__title">-->
<!--                           Взрослые-->
<!--                        </strong>-->
<!--                        <span class="amount__subtitle">-->
<!--							от 18 лет-->
<!--						</span>-->
<!--                     </div>-->
<!--                     <div class="amount__range">-->
<!--                        <v-btn :icon="mdiPlus" density="comfortable" variant="tonal" @click="peopleCount.adults -= 1"-->
<!--                               :disabled="peopleCount.adults === 1"/>-->
<!--                        <strong class="amount__output">{{ peopleCount.adults }}</strong>-->
<!--                        <v-btn :icon="mdiPlus" density="comfortable" variant="tonal" @click="peopleCount.adults += 1"/>-->
<!--                     </div>-->
<!--                  </div>-->
<!--                  <div class="amount">-->
<!--                     <div class="amount__info">-->
<!--                        <strong class="amount__title">-->
<!--                           Дети-->
<!--                        </strong>-->
<!--                        <span class="amount__subtitle">-->
<!--							от 0 до 17 лет-->
<!--						</span>-->
<!--                     </div>-->
<!--                     <div class="amount__range">-->
<!--                        <v-btn :icon="mdiMinus" density="comfortable" variant="tonal" @click="peopleCount.children -= 1"-->
<!--                               :disabled="peopleCount.children === 0"/>-->
<!--                        <strong class="amount__output">{{ peopleCount.children }}</strong>-->
<!--                        <v-btn :icon="mdiPlus" density="comfortable" variant="tonal"-->
<!--                               @click="peopleCount.children += 1"/>-->
<!--                     </div>-->

<!--                  </div>-->
<!--                  <v-btn width="100%" @click="guestSetMenuIsOpen = false">Готово</v-btn>-->
<!--               </v-card-item>-->
<!--            </v-card>-->
<!--         </v-menu>-->
         <div class="booking__submit">
            <v-btn aria-label="show listings" @click="scrollBottom" :prepend-icon="mdiMagnify" width="100%"
                   class="booking__submit_btn">Найти жилье
            </v-btn>
         </div>
      </div>


   </form>
   <BookingSearchLocation/>
   <BookingSetDate/>
</template>

<style scoped lang="scss">

.search__chips-wrapper {
   display: flex;
   flex-wrap: wrap;
   gap: 12px;
   margin-top: 24px;
   margin-bottom: 40px;
}

@media screen and (max-width: 950px) {
   .booking__desktop {
      display: none !important;
   }
   .booking__mobile {
      display: block !important;
   }

   .search__filter-btn {
      display: none;
   }
}

@media screen and (max-width: 450px) {
   .search__submit-btn {
      display: none !important;
   }
   .search__filter-chip {
      display: none;
   }
   .search__filter-btn {
      display: flex !important;
      width: 100%;
   }
}

.booking__mobile {
   display: none;

   .booking__input {


      height: 40px;
      padding-left: 8px;
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;

      box-shadow: none;
   }

   .booking__location {
   
      padding-left: 16px;
      width: 100%;
      display: flex;
      gap: 8px;
      align-items: center;
      height: 50px;

      box-shadow: none !important;
      border: 1px solid #D9D9D9;
      border-radius: 16px;
   }

   .search__bar {
      display: flex;
      gap: 16px;
      align-items: center;
      margin-bottom: 16px;

      .booking__input {
         margin-bottom: 0 !important;
      }

   }

}


.amount {
   display: flex;
   justify-content: space-between;
   align-items: center;
   margin-bottom: 16px;

   &__info {
      & > * {
         display: block;
      }
   }

   &__range {
      display: flex;
      gap: 8px;
      align-items: center;
   }

}


.booking {


   width: 100%;


   &__date {
      display: flex;
      gap: 16px;
   }


}

.booking__desktop {
   color: #111016FF;
   display: grid;
   grid-template-columns: 270px 1fr .7fr 170px;
   @apply shadow-sm;
   border: 1px solid rgba(106, 109, 117, .3);
   align-items: center;
   //margin-top: 32px;
   border-radius: 16px;
   padding-right: 16px;

   .booking__input {
      background: rgba(255, 255, 255, 0) !important;
      padding-left: 16px;
      width: 100%;
      display: flex;
      gap: 8px;
      align-items: center;
      height: 65px;
      border-radius: 0;
      box-shadow: none;

      &.error span {
         color: #ff7878;
      }

      &:not(&_first)::before {
         background: #D9D9D9;
         bottom: 15px;
         content: "";
         left: -1px;
         position: absolute;
         top: 15px;
         transition: opacity .2s ease;
         width: 2px;
      }
   }
}

</style>