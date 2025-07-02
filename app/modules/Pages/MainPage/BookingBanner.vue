<script setup lang="ts">
import BookingMainForm from "~/modules/Booking/components/BookingMainForm.vue";
import {mdiArrowRight, mdiArrowRightBoldBoxOutline, mdiArrowRightCircleOutline, mdiMagnify} from "@mdi/js";
import MenuMain from "~/modules/Menu/components/MenuMain.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import BonusProgramModal from "~/modules/Common/BonusProgramModal.vue";
import InstIcon from "~/modules/Pages/MainPage/Icons/InstIcon.vue";
import TelegaIcon from "~/modules/Pages/MainPage/Icons/TelegaIcon.vue";
import VkIcon from "~/modules/Pages/MainPage/Icons/VkIcon.vue";

const {searchData} = useSearch();

const bonusProgramInfo = ref(false);

prerenderRoutes(["/search"]);
</script>

<template>
   <MenuMain class="banner__menu_mobile"/>
	<header
		class="banner"
	>

		<div class="banner__body">
			<MenuMain variant="light" class="banner__menu_desktop mt-1" />
			<div class="banner__wrapper wrapper ">
<!--				<svg width="84" height="18" viewBox="0 0 84 18" fill="none" xmlns="http://www.w3.org/2000/svg" class="mb-2">-->
<!--					<path d="M3 16.6711L8.96668 4.73778C9.7367 3.19773 11.9344 3.19773 12.7045 4.73778L16.8022 12.9334C17.5723 14.4734 19.77 14.4734 20.54 12.9334L24.6378 4.73778C25.4078 3.19773 27.6056 3.19773 28.3756 4.73778L32.4734 12.9334C33.2434 14.4734 35.4411 14.4734 36.2112 12.9334L40.3089 4.73778C41.079 3.19773 43.2767 3.19773 44.0467 4.73778L48.1445 12.9334C48.9145 14.4734 51.1123 14.4734 51.8823 12.9334L55.9801 4.73778C56.7501 3.19773 58.9478 3.19773 59.7179 4.73778L63.8156 12.9334C64.5857 14.4734 66.7834 14.4734 67.5534 12.9334L71.6512 4.73778C72.4212 3.19773 74.619 3.19773 75.389 4.73778L81.3557 16.6711" class="stroke-white/90" stroke-width="4"/>-->
<!--				</svg>-->
				<h1 class="banner__title">
					Жилье в Абхазии <br />
					посуточно
				</h1>
				<div class="flex gap-2 md:mb-12 mb-10">
					<v-btn density="compact" variant="tonal" color="white" target="_blank" external href="https://vk.com/aura_tourr" class="btn">
						<VkIcon class="vk-icon mr-2"/>
						<span>ВКонтакте</span>
					</v-btn>
					<v-btn density="compact" variant="tonal" color="white" target="_blank" external href="https://t.me/laura_tour" class="btn">
						<TelegaIcon class="mr-2"/>
						<span>Telegram</span>
					</v-btn>
				</div>
            <div class="booking__form_desktop">
               <BookingMainForm />
            </div>
            <div class="booking__form_mobile">
              <v-btn class="mobile-booking-btn !text-md3-primary !font-semibold !text-xl" color="surface" :height="45" block :append-icon="mdiArrowRightCircleOutline" to="/search">Выбрать курорт</v-btn>
            </div>
            <div class="banner__cities">
					<v-chip-group show-arrow>
						<div
							style="
                                display: flex;
                                align-items: center;
                                margin-right: 10px;
                            "
						>
							Например
						</div>
						<v-chip
							v-for="city of searchData.cities.slice(0,6)"
							variant="outlined"
							:key="city.id"
							:aria-label="`Искать жильё в ${city.cityName}`"
							:to="`/search/city/${city.slug}`"
						>{{city.cityName}}</v-chip>
					</v-chip-group>
				</div>
			</div>
		</div>
	</header>
<!--	<BonusProgramModal v-model="bonusProgramInfo"/>-->
</template>

<style lang="scss" scoped>

.vk-icon {
	height: 14px;
}

.banner__menu_mobile {
   display: none;
	margin-top: 12px;
   @media screen and (max-width: 750px) {
      display: block;
   }
}


.mobile-btn {

}

.banner__wrapper {
   padding: 0 20px;
}


.banner {
	height: 550px;
	background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.1)),
		url("/main-page/banner.webp");
	background-size: cover;
	background-position: center;
   padding-top: 32px;
   
   @media screen and (max-width: 750px){
      padding-top: 0
   }
   
	&__menu_desktop {
      display: block;
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
	}
	
	.share__title {
		color: rgba(white, .9);
		margin-bottom: 16px;
		font-weight: 500;
		font-size: 18px;
	}
	
	.share__link {
		display: flex;
		gap: 10px;
		color: #FFFFFF;
		align-items: center;
	}
	
	.divider {
		width: 1px;
		height: 24px;
		background: rgba(white, .8);
	}
	
	.share__links {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-bottom: 32px;
	}
	
	&__title {
		font-size: clamp(26px, 8vw, 42px);
		color: #ffffff;
		/* line-height: 56px; */
		font-weight: 600;
		margin-bottom: 20px;
	}
	
	&__info {
		border-left: 3px solid #F2A30F;
		padding: 4px 0 4px 12px;
		margin-bottom: 32px;
		
		p {
			font-size: 20px;
			color: #fff;
			margin-bottom: 8px;
		}
		
		button {
			color: #F2A30F;
		}
	}
	&__body {
		height: 100%;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}
	
	&__cities {
		color: white;
		margin-top: 32px;
	}



   .booking__form_mobile {
      display: none;
   }
	
	@media screen and (max-width: 750px) {
      height: fit-content;
      border-radius: 24px 24px 0 0;
      margin-top: 20px;


      background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.3)),
         url("/main-page/banner.webp");
      &__body {
         display: block;
         padding: 48px 0;

      }

      .booking__form_desktop {
         display: none;
      }

      .booking__form_mobile {
         display: block;
      }

      .banner__menu_desktop {
         display: none;
      }

      .banner__menu_mobile {
         display: block;
      }

		&__title {
			//font-size: 30px;
			margin-bottom: 16px;
		}
		
		&__info {
			padding: 2px 0 2px 8px;
			p {
				font-size: 16px;
				margin-bottom: 4px;
			}
		}
	}
	
	@media screen and (max-height: 620px){
		padding: 32px 0;
		height: auto;
	}
}
</style>
