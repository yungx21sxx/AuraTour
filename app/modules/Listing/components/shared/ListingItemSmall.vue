<script setup lang="ts">
import type {IListingPreviewResponse} from "~~/types/response.types";
import {mdiMapMarker, mdiCircleSmall}  from "@mdi/js";
import type {IListingCatalogResponse, IListingItemResponse} from "#shared/types/response/listing.response";
import useListingModal from "~/modules/Search/composables/useListingModal";

const props = defineProps<{
	listing: IListingItemResponse,
   modal?: boolean,
  external?: boolean
}>();

const emit = defineEmits(['open-modal']);
const {isMobile} = useDevice();

const {
   isOpen: listingModalIsOpen,
   currentListingId,
   currentListingCID,
   currentSource,
   openModal: openListingModal,
   closeModal: closeListingModal
} = useListingModal();

const link = props.listing.sourceType === 'MANUAL' ? `/listing/${props.listing.id}` : `/hotel/${props.listing.CID}`

</script>

<template>
	<NuxtLink class="w-[280px] text-md3-onSurface cursor-pointer" :to="link" :external="external">
		<!-- Фото -->
		<img class="h-[170px] rounded-2xl object-cover w-full" loading="lazy" :alt="listing.title" v-if="listing.photos.length" :src="listing.photos[0]"/>
		
		<div class="mt-3">
			<!-- Название объекта -->
			<div class="text-base mb-3 overflow-hidden whitespace-nowrap text-ellipsis">{{ listing.title }}</div>
			
			<!-- Город и расстояние до моря -->
      <div
          class="flex mt-1 items-center gap-1 text-sm text-md3-secondary -ml-1 mb-4"
      >
        <v-icon color="primary" :icon="mdiMapMarker"></v-icon>
        <div>{{ listing.city }}, {{ listing.seaDistance }}</div>
      </div>
			
			<!-- Цена -->
			<div class="flex mb-2 gap-0.5">
            <span class="font-semibold text-md3-onSurfaceVariant">
                от {{ listing.minPrice.toLocaleString('ru-RU') }} ₽
            </span>
				<v-icon :icon="mdiCircleSmall" color="onSurfaceVariant"/>
				<span class="text-md3-onSurfaceVariant font-normal leading-6 flex items-center">в сутки</span>
			</div>
		</div>
	</NuxtLink>
</template>

<style scoped>
/* Стили для элементов с псевдо-элементами, которые сложно реализовать через Tailwind */
.listing__advs {
	@apply flex flex-wrap mb-4;
}

.listing__adv {
	@apply text-md3-onSurface flex items-center text-sm;
}

.listing__adv:not(.listing__adv_last)::after {
	@apply flex items-center justify-center;
	content: "·";
	height: 14px;
	font-size: 20px;
	left: -14px;
	width: 14px;
}
</style>