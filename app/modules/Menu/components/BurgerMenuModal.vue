<!-- grey-lighten-4 -->

<script setup lang="ts">
import useBurgerMenu from "~/modules/Menu/composables/useBurgerMenu";
import {useAuthUser} from "~/modules/Auth/composables/useAuthUser";
import {
   mdiAccountCircleOutline, mdiAccountLockOpen,
   mdiChevronLeft,
   mdiClose, mdiHeartOutline, mdiHelpCircleOutline,
   mdiHomeVariantOutline, mdiInformationBoxOutline, mdiInformationOutline,
   mdiLogout,
   mdiMagnify
} from "@mdi/js";
import BookingMainForm from "~/modules/Booking/components/BookingMainForm.vue";
import MainLogo from "~/modules/Menu/icons/MainLogo.vue";
import useFavorites from "~/components/pages/Favorites/useFavorites";
import UserIcon from "~/modules/Menu/icons/UserIcon.vue";
import LikeIcon from "~/modules/Menu/icons/LikeIcon.vue";
import HelpIcon from "~/modules/Menu/icons/HelpIcon.vue";
import InfoIcon from "~/modules/Menu/icons/InfoIcon.vue";
import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import BtnSecondary from "~/modules/Common/UI/BtnSecondary.vue";
import useAuthModal from "~/modules/Auth/composables/useAuthModal";
import {useAuth} from "~/modules/Auth/composables/useAuth";
import useLandLordModal from "~/modules/Common/useLandLordModal";
const {searchData} = useSearch();
const menu = ref(true)
const authUser = useAuthUser();
const {isMobile} = useDevice();

const {logout} = useAuth()
const {burgerMenuIsOpen, open, close} = useBurgerMenu();
const menuPosition = ref(1);

const {openAuthModal} = useAuthModal();

const landLordModal = useLandLordModal();
</script>

<template>
   <v-dialog :fullscreen="isMobile" max-width="600px" v-model="burgerMenuIsOpen" transition="scroll-x-transition">
      <v-card class="nav" color="grey-lighten-4">
         <div class="toolbar">
            <NuxtLink to="/" external style="display: flex; align-items: center">
               <MainLogo :variant="'dark'" class="toolbar__logo"/>
            </NuxtLink>

            <v-icon :icon="mdiClose" @click="close"></v-icon>
         </div>
         <div>
            <v-window v-model="menuPosition">
               <v-window-item :value="1">
                  <div class="nav__body">
                     <v-card @click="menuPosition += 1"  elevation="0" class="nav__search" color="surfaceVariant">
                        <v-icon :icon="mdiMagnify"/>
                        <span class="ml-2">Выберите курорт | Даты</span>
                     </v-card>
                     <div class="space-y-6 py-2">
                        <NuxtLink class="nav__link" to="/favorites" external>
                           <LikeIcon class="nav__icon" />
                           <span>Избранное</span>
                        </NuxtLink>
                        <NuxtLink class="nav__link" to="/help" external>
                           <HelpIcon class="nav__icon" />
                           <span>Помощь</span>
                        </NuxtLink>
                        <NuxtLink class="nav__link" to="/about" external>
                           <InfoIcon class="nav__icon" />
                           <span>О нас</span>
                        </NuxtLink>
                     </div>
                     <div v-if="!authUser">
                        <v-btn @click="openAuthModal" :prepend-icon="mdiAccountCircleOutline" block class="mb-4">Регистрация / Вход</v-btn>
                        <v-btn variant="outlined" color="primary" block :prepend-icon="mdiHomeVariantOutline" @click="landLordModal = true">Сдать жилье</v-btn>
                     </div>

                     <div v-else style="margin: 0 -20px">
                        <v-list>
                           <v-list-item
                               :title="`${authUser.name} ${authUser.surname || ''}`"
                               :subtitle="authUser.email"
                           >
                              <template #prepend>
                                 <v-avatar  v-if="authUser.avatar">
                                    <v-img :src="authUser.avatar"/>
                                 </v-avatar>
                                 <v-avatar v-else color="primary">{{authUser.name[0]}}</v-avatar>
                              </template>
                           </v-list-item>
                        </v-list>
                        <v-divider></v-divider>
                        <v-list class="mt-2">
                           <v-list-item>
                              <BtnPrimary
                                  :prepend-icon="mdiAccountLockOpen"
                                  v-if="['MANAGER', 'ADMIN'].includes(authUser.role)"
                                  href="/admin/bookings"
                                  block
                                  class="mb-2"
                              >Админка</BtnPrimary>
                              <BtnPrimary
                                  :prepend-icon="mdiAccountCircleOutline"
                                  v-if="authUser"
                                  href="/lk/profile"
                                  block
                              >Личный кабинет</BtnPrimary>
                           </v-list-item>
                           <v-list-item>
                              <BtnSecondary href="/lk/listings" block :prepend-icon="mdiHomeVariantOutline">Мои объекты</BtnSecondary>
                           </v-list-item>
                           <v-list-item>
                              <BtnSecondary @click="logout" block :prepend-icon="mdiLogout">Выйти</BtnSecondary>
                           </v-list-item>
                        </v-list>
                     </div>
                  </div>
                  <div class="nav__cities">
                     <div class="nav__title">Популярные направления</div>
                     <div class="nav__chips">
                        <v-chip
                            v-for="city of searchData.cities.slice(0, 6)"
                            variant="outlined"
                            :key="city.id"
                            external
                            :href="`/search/city/${city.slug}`"
                        >{{city.cityName}}</v-chip>
                     </div>
                  </div>
                  <div class="nav__cities">
                     <div class="nav__title">Типы жилья</div>
                     <div class="nav__chips">
                        <v-chip
                            variant="outlined"
                            v-for="type of searchData.listingTypes"
                            :key="type.id"
                            external
                            :href="`/search/type/${type.slug}`"
                        >{{type.name}}</v-chip>
                     </div>
                  </div>
               </v-window-item>
               <v-window-item :value="2">
                  <div style="padding: 20px 16px">
                     <v-chip @click="menuPosition -= 1" color="#7059FF" :prepend-icon="mdiChevronLeft" class="mb-6">Назад</v-chip>
                     <BookingMainForm @submit="close"/>
                  </div>
               </v-window-item>
            </v-window>

         </div>
      </v-card>
   </v-dialog>

</template>

<style scoped lang="scss">

.toolbar {
   display: flex;
   align-items: center;
   justify-content: space-between;
   padding: 16px 20px;
   border-bottom: 1px solid #F0F2F9;
   &__logo {
      height: 24px;
      width: auto;
   }
}

.nav {
   &__body {
      display: flex;
      flex-direction: column;
      gap: 24px;
      padding: 20px 16px;
      border-bottom: 1px solid #F0F2F9;
   }

   &__chip {
      background: #F1F3F9;
      border-radius: 8px;
      padding: 4px 16px;
      color: #2A2536;
   }

   &__chips {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-top: 16px;
   }

   &__cities {
      padding: 16px 20px;
   }

   &__link {
      display: flex;
      align-items: center;
      gap: 16px;
      color: #2A2536;
      text-decoration: none;
      padding: 4px;
      border-radius: 12px;
      font-weight: 500;
      @apply text-md3-onSurfaceVariant;
      font-size: 16px;
      transition: background-color 0.2s ease, transform 0.1s ease;
      will-change: transform;
      touch-action: manipulation;
      user-select: none;

      &:active {
         transform: scale(0.96);
      }

      .v-icon {
         color: inherit;
         transition: color 0.2s;
      }
   }

   &__search {
      border-radius: 16px;
      padding: 10px 16px;
   }
}

</style>