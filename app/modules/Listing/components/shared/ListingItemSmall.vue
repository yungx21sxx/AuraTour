<script setup lang="ts">
import type {IListingPreviewResponse} from "~~/types/response.types";
import {mdiMapMarker, mdiCircleSmall}  from "@mdi/js";
import type {IListingCatalogResponse, IListingItemResponse} from "#shared/types/response/listing.response";
import useListingModal from "~/modules/Search/composables/useListingModal";

const props = defineProps<{
	listing: IListingItemResponse,
   modal?: boolean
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


const goToListing = async () => {
   if (props.modal) {
      openListingModal({
         listingId: props.listing.id,
         source: props.listing.sourceType,
         listingCID: props.listing.CID
      });
   } else {
      const link = props.listing.sourceType === 'MANUAL' ? `/listing/${props.listing.id}` : `/hotel/${props.listing.CID}`
      await navigateTo(link);
   }
}

</script>

<template>
	<div class="listing" elevation="0" @click="goToListing">
		<!-- Фото -->
		<img class="listing__photo object-cover w-full" loading="lazy" :alt="listing.title" v-if="listing.photos.length" :src="listing.photos[0]"/>
		
		<div class="listing__info">
			<!-- Название объекта -->
			<div class="listing__title">{{ listing.title }}</div>
			
			<!-- Город и расстояние до моря -->
			<v-chip
				variant="text"
				:prepend-icon="mdiMapMarker"
				class="listing__city"
				color="#818487"
         >
				{{ listing.city }} {{ listing.seaDistance }}
			</v-chip>
			
			<!-- Цена -->
			<div class="listing__price price">
            <span class="price__value">
                от {{ listing.minPrice.toLocaleString('ru-RU') }} ₽
            </span>
				<v-icon :icon="mdiCircleSmall" color="#818487"/>
				<span class="price__desc">в сутки</span>
			</div>
		</div>
	</div>
</template>

<style scoped lang="scss">

	.listing {
		width: 280px;
		color: #111016FF;
		&__advs {
			display: flex;
			flex-wrap: wrap;
			margin-bottom: 16px;
		}
		&__adv {
			color: #111016FF;
			//margin-right: 8px;
			display: flex;
			align-items: center;
			font-size: 14px;
			&:not(&_last)::after {
				align-items: center;
				content: "·";
				display: flex;
				height: 14px;
				font-size: 20px;
				justify-content: center;
				left: -14px;
				width: 14px;
			}
		}
		&__photo {
			height: 170px;
			border-radius: 16px;
		}
		&__info {
			margin-top: 12px;
		}
		&__title {
			font-size: 16px;
			margin-bottom: 4px;
			overflow:hidden;
			white-space:nowrap;
			text-overflow: ellipsis;
		}
		&__city {
			color: #6a6d81;
			margin-bottom: 12px;
			margin-left: -10px;
		}
		&__price {
			display: flex;
			margin-bottom: 8px;
			gap: 2px;
		}
	}
	
	.price {
		&__value {
			font-weight: 600;
		}
		
		&__desc {
			color: #6a6d81;
			font-weight: 400;
			line-height: 24px;
			display: flex;
			align-items: center;
		}
	}
	

</style>