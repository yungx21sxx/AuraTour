<script setup lang="ts">
	import useSearch from "~/modules/Booking/composables/useSearch";
	import {mdiArrowRight} from "@mdi/js";
	
	const {popularCitiesWithPhoto} = useSearch();
	

	const showListingCount = useShowListingCount()
	function formatVariants(count: number) {
		const wordForms = ["вариант", "варианта", "вариантов"]; // Формы слова для склонения
		let n = Math.abs(count) % 100; // Обработка отрицательных чисел и приведение к диапазону 0-99
		const n1 = n % 10;
		
		if (n > 10 && n < 20) return `${count} ${wordForms[2]}`;
		if (n1 > 1 && n1 < 5) return `${count} ${wordForms[1]}`;
		if (n1 === 1) return `${count} ${wordForms[0]}`;
		
		return `${count} ${wordForms[2]}`;
	}
	

</script>

<template>
	<div class="popular wrapper">
		<h2 class="popular__title " itemprop="name">Популярные направления</h2>
		
		<div class="popular__cities_desktop">
         <div v-for="city of popularCitiesWithPhoto" class="city">
            <v-card :href="`/search/city/${city.slug}`" class="city-mobile-image">
               <v-img aspect-ratio="1" class="city__img" height="200px" cover :src="city.photo">
                  <!--						<v-chip color="#7059FF" variant="flat" class="city__count">-->
                  <!--							<span itemprop="price">от {{ city.minPrice }} ₽</span>-->
                  <!--						</v-chip>-->
               </v-img>
            </v-card>

            <h4 class="city__title mt-2 ">{{ city.cityName }}</h4>
         </div>
		</div>
		
		<div class="popular__cities_mobile">
			<div v-for="city of popularCitiesWithPhoto" class="city">
				<v-card :href="`/search/city/${city.slug}`" class="city-mobile-image">
					<v-img aspect-ratio="1" class="city__img" cover :src="city.photo">
<!--						<v-chip color="#7059FF" variant="flat" class="city__count">-->
<!--							<span itemprop="price">от {{ city.minPrice }} ₽</span>-->
<!--						</v-chip>-->
					</v-img>
				</v-card>
				
				<h4 class="city__title">{{ city.cityName }}</h4>
			</div>
		</div>
	</div>
</template>

<style scoped lang="scss">

	.popular {
		margin-top: 42px;
		
		&__title {
			//text-align: center;
			font-size: 32px;
		}
		.city {
			border-radius: 16px !important;
		}
		
		
		&__cities_desktop {
			margin-top: 24px;
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
			gap: 24px;
		}
		
		&__cities_mobile {
			display: none;
			border-radius: 12px !important;
		}
		
		@media screen and (max-width: 650px){
			
			&__cities_desktop {
				display: none;
			}
			&__cities_mobile {
				display: grid;
				margin-top: 24px;
				grid-template-columns: 1fr 1fr;
			
				gap: 16px;
			}
			
			&__title {
				font-size: 24px;
            @apply text-md3-tertiary;
			}
		}
		
	}
	
	.popular__cities_mobile .city {
		border-radius: 16px;
		&__img {
			border-radius: 16px;
		}
		h4 {
			margin-top: 6px;
			text-align: center;

         @apply text-md3-tertiaryFixedDim;
		}
		&__count {
			position: absolute;
			top: 8px;
			right: 8px;
			color: #FFFFFF !important;
		}
		.city-mobile-image {
			border-radius: 16px;
		}
	}
	
	.popular__cities_desktop .city {
		position: relative;
		
		
		&__content {
			height: 100%;
			display: flex;
			flex-direction: column;
			justify-content: flex-end;
		}
		
		&__info {
			display: flex;
			
			margin-top: auto;
			align-items: center;
			justify-content: space-between;
			padding: 16px;
		}
		&__title {
			font-size: 20px;
         font-weight: 500;
         @apply text-md3-tertiaryFixedDim;
		}
		&__count {
			position: absolute;
			top: 16px;
			right: 16px;
			color: #FFFFFF !important;
		}
	}

</style>