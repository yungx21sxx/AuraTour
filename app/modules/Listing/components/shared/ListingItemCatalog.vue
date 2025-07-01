<script setup lang="ts">
import useBooking from "~/modules/Booking/composables/useBooking";
import {getWordWithProperEnding} from "~/utils/utils";
import useFavorites from "~/components/pages/Favorites/useFavorites";
import {VIconBtn} from "vuetify/labs/components";
import {
   mdiHeartOutline,
   mdiHeart,
   mdiMapMarker,
   mdiBed,
   mdiScoreboard,
   mdiCalendar,
   mdiComment,
   mdiArrowRight
} from '@mdi/js'
import BedIcon from "~/modules/Listing/icons/BedIcon.vue";
import FitIcon from "~/modules/Listing/icons/FitIcon.vue";
import RoomsIcon from "~/modules/Listing/icons/RoomsIcon.vue";
import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
import {useAuthUser} from "~/modules/Auth/composables/useAuthUser";
import type {IListingItemResponse} from "#shared/types/response/listing.response";
import {format} from "date-fns";
import useListingModal from "~/modules/Search/composables/useListingModal";
const {listing, target = 'catalog', modal = false} = defineProps<{
   listing: IListingItemResponse,
   modal?: boolean,
   target?: 'lk' | 'catalog',
}>();


const {
   isOpen: listingModalIsOpen,
   currentListingId,
   currentListingCID,
   currentSource,
   openModal: openListingModal,
   closeModal: closeListingModal
} = useListingModal()

const route = useRoute();

defineOptions({inheritAttrs: false})


const authUser = useAuthUser()

const {addToFavorites, removeFromFavorites, favoriteListingIDs} = useFavorites();
const {bookingModals, peopleCount} = useBooking()

const inFavorite = computed(() => {
   return listing.id ? favoriteListingIDs.value.includes(listing.id) : false
})

interface QueryParams {
   checkIn: string | null;
   checkOut: string | null;
   children: number;
   adults: number;
   childrenAges: (number | null)[];
}

function createQueryParams(params: QueryParams): string {
   const query = new URLSearchParams();

   if (params.checkIn) {
      query.append('checkIn', params.checkIn);
   }

   if (params.checkOut) {
      query.append('checkOut', params.checkOut);
   }

   const isDefaultGuests = params.adults === 2 && params.children === 0;
   if (!isDefaultGuests) {
      query.append('adults', params.adults.toString());
      if (params.children > 0 || params.adults !== 2) {
         query.append('children', params.children.toString());
         // Add children's ages to the query
         params.childrenAges.forEach((age, index) => {
            if (age !== null) {
               query.append(`childrenAges`, age.toString());
            }
         });
      }
   }
   return query.toString();
}

const listingLink = computed(() => {
   const {from: checkIn, to: checkOut} = bookingModals.value.date;
   const queryString = createQueryParams({
      checkIn: checkIn ? format(new Date(checkIn), 'yyyy-MM-dd') : null,
      checkOut: checkOut ? format(new Date(checkOut), 'yyyy-MM-dd') : null,
      adults: peopleCount.value.adults,
      children: peopleCount.value.children,
      childrenAges: peopleCount.value.childrenAges,
   });
   if (listing.sourceType === 'ALEAN') {
      return `/hotel/${listing.CID}${queryString ? `?${queryString}` : ''}`
   }

   // Убираем слеш перед параметрами и добавляем "?" только если есть параметры
   return `/listing/${listing.id}${queryString ? `?${queryString}` : ''}`;
});

const seaDistance = computed(() => {
   if (listing.seaDistance) {
      return `${listing.seaDistance} м до моря`;
   }
   if (listing.distanceList) {
      const seaItem = listing.distanceList.find(i => i.Name.toLowerCase().includes('мор'));
      if (seaItem) {
         return `${seaItem.Distance} м до моря`;
      }
   }
   return '';
});

const {isMobile} = useDevice();

const openModal = () => {
   openListingModal({
      listingId: listing.id,
      listingCID: listing.CID,
      source: listing.sourceType
   });
};

</script>

<template>
   <div class="w-full rounded-lg overflow-hidden" v-bind="$attrs" itemscope color="#fff">
      <v-carousel
          hide-delimiter-background
          hide-delimiters
          show-arrows="hover"
          color="transparent"
          class="listing__carousel"
          height="190px"
      >
<!--         <v-chip-->
<!--             variant="flat"-->
<!--             :prepend-icon="mdiComment"-->
<!--             class="carousel__reviews"-->
<!--             v-if="listing.reviewCount !== 0"-->
<!--         >-->
<!--            {{ getWordWithProperEnding(listing.reviewCount, 'отзыв') }}-->
<!--         </v-chip>-->

         <v-icon-btn
             :icon="inFavorite ? mdiHeart : mdiHeartOutline"
             aria-label="like"
             density="comfortable"
             color="rgba(255,255,255,.8)"
             class="carousel__btn"
             @click="listing.id ? (inFavorite ? removeFromFavorites(listing.id) : addToFavorites(listing.id)) : undefined"
         ></v-icon-btn>

         <v-carousel-item v-for="photo in listing.photos" :key="photo">
            <NuxtLink
                :to="listingLink"
                @click.stop
                class="block h-full"
                :rel="!listing.isHotelType ? 'nofollow' : null"
            >
               <img
                   :src="photo"
                   style="object-fit: cover"
                   :alt="listing.title"
                   class="carousel__img"
                   loading="lazy"
                   itemprop="image"
               />
            </NuxtLink>
         </v-carousel-item>
      </v-carousel>

      <div class="mt-4 flex flex-col">
         <div v-if="target === 'lk'" class="mb-2">
            <v-chip
                variant="flat"
                color="yellow"
                class="text-black text-sm"
                v-if="!listing.validated"
            >
               Ожидает проверки
            </v-chip>
            <v-chip
                variant="flat"
                color="blue"
                class="text-white text-sm"
                v-else
            >
               Объект размещен
            </v-chip>
         </div>

         <NuxtLink
             :to="listingLink"
             :rel="!listing.isHotelType ? 'nofollow' : null"
         >
            <h3 class="text-[18px] font-medium text-md3-onSurfaceVariant mb-2 truncate">
               {{ listing.title }}
            </h3>
         </NuxtLink>
         <div>
            <div
                class="flex mt-1 items-center gap-1 text-sm text-gray-600 -ml-1"
            >
               <v-icon color="primary" :icon="mdiMapMarker"></v-icon>
               <div>{{ listing.city }}, {{ seaDistance }}</div>
            </div>
         </div>


         <v-chip-group
             v-if="authUser && authUser.role === 'ADMIN'"
             class="mt-2"
         >
            <v-chip
                :color="listing.sourceType === 'ALEAN' ? 'red' : 'green'"
                class="text-sm"
            >
               {{ listing.sourceType === 'ALEAN' ? 'Алеан' : 'Наш' }}
            </v-chip>
            <v-chip :prepend-icon="mdiScoreboard" class="text-sm text-gray-700" v-if="'score' in listing">
               {{ (listing as any).score }}
            </v-chip>
            <v-chip :prepend-icon="mdiCalendar" class="text-sm text-gray-700">
               {{
                  new Date(listing.createdAt).toLocaleDateString('ru-RU', {
                     day: '2-digit',
                     month: 'short',
                     year: 'numeric',
                  })
               }}
            </v-chip>
         </v-chip-group>
         <div class="flex justify-between items-center pb-2 mt-4">
            <div>
               <div v-if="listing.calculatedPrices">
                  <div class="md:text-lg text-base text-md3-primary">
                     <span itemprop="price" class="font-semibold">
                       {{ listing.isHotelType ? 'от ' : '' }} {{ listing.calculatedPrices.dailyPrice?.toLocaleString('ru-RU') }} ₽
                     </span>
                     <span class="text-sm text-gray-600">за сутки</span>
                  </div>
                  <p class="text-sm text-gray-600 mt-1">
                     <span class="text-sm text-gray-600">{{ formatDays(listing.calculatedPrices.nightsCount) }}: </span>
                     <span itemprop="priceRange">
                             {{ listing.isHotelType ? 'от ' : '' }} {{
                           listing.calculatedPrices.totalPrice?.toLocaleString('ru-RU')
                        }} ₽
                     </span>
                  </p>
               </div>
               <div v-else>
                  <div class="text-lg  text-md3-primary font-semibold">
                     от {{ listing.minPrice?.toLocaleString('ru-RU') }} ₽
                  </div>
                  <div class="text-sm text-gray-600">за сутки</div>
               </div>
            </div>
            <v-btn
                :append-icon="mdiArrowRight"
                :rel="!listing.isHotelType ? 'nofollow' : null"
                :to="listingLink"
                class="ml-4"
                variant="tonal"
            >
               Подробнее
            </v-btn>
         </div>
      </div>
   </div>
</template>

<style scoped lang="scss">

.carousel__btn {
   position: absolute;
   z-index: 2;
   right: 8px;
   top: 8px;
}

.carousel__reviews {
   position: absolute;
   z-index: 2;
   left: 8px;
   top: 8px;
}

.carousel__link {
   display: block;
   height: 100%;
}


.carousel__img {
   height: 100%;
   width: 100%;
   object-fit: cover;
   object-position: center;
}

.listing__carousel {
   height: 190px !important;
   border-radius: 16px;
}
</style>
