<script setup lang="ts">
  import {
    mdiEmailOutline,
    mdiMapMarkerOutline,
    mdiPhoneOutline,
    mdiWrenchCogOutline,
  } from '@mdi/js';
  import useAuthModal from '~/modules/Auth/composables/useAuthModal';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import MainLogo from '~/common/ui/menu/icons/MainLogo.vue';

  const { openAuthModal } = useAuthModal();
  const authUser = useAuthUser();

  const gotToLK = async () => {
    if (authUser.value) {
      await navigateTo('/lk/profile');
    } else {
      openAuthModal();
    }
  };
</script>

<template>
  <footer class="bg-md3-surface pt-8 pb-8 mt-12">
    <div class="wrapper">
      <!-- Main content grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
        <!-- Logo and Social Links -->
        <div class="footer-section order-1 lg:order-1">
          <NuxtLink
            to="/public"
            class="inline-flex items-center gap-2 mb-4"
            aria-label="Главная страница"
          >
            <MainLogo :variant="'dark'" />
          </NuxtLink>

          <div class="mt-6">
            <h3 class="text-md3-onSurface text-sm font-medium mb-4">
              <span class="hidden lg:block">Подписывайтесь на наши соц. сети!</span>
              <span class="lg:hidden">Новости и лучшие предложения</span>
            </h3>

            <div class="flex items-center gap-4 mb-6">
              <NuxtLink
                target="_blank"
                rel="noopener noreferrer"
                external
                to="https://vk.com/aura_tourr"
                class="flex items-center gap-2.5 text-md3-onSurface hover:text-md3-primary transition-colors duration-200"
              >
                <svg
                  width="27"
                  height="16"
                  viewBox="0 0 27 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M26.3885 1.10037C26.1061 1.9989 25.6929 2.85137 25.1621 3.63058L25.1834 3.59698C24.6794 4.43329 24.0774 5.39953 23.3776 6.4957C22.7775 7.36113 22.4598 7.80915 22.4245 7.83977C22.2651 8.04024 22.1615 8.27898 22.1241 8.53197L22.123 8.53981C22.1519 8.76794 22.2583 8.97938 22.4245 9.13904L22.8746 9.63859C25.2825 12.102 26.6368 13.8 26.9376 14.7326C26.9946 14.8858 27.013 15.0506 26.991 15.2125C26.969 15.3745 26.9074 15.5285 26.8116 15.6612L26.8138 15.6578C26.7003 15.7738 26.5622 15.863 26.4096 15.919C26.2569 15.975 26.0937 15.9964 25.9317 15.9815H25.9362H22.9702C22.5911 15.9815 22.2423 15.8493 21.9688 15.6298L21.9722 15.632C21.5822 15.313 21.2239 14.9575 20.9022 14.5702L20.8921 14.5568C20.3737 13.9736 19.9139 13.4826 19.5126 13.0839C18.1759 11.819 17.1895 11.1865 16.5534 11.1865C16.3482 11.1693 16.1433 11.2227 15.9728 11.3377L15.9762 11.3355C15.9034 11.4267 15.8498 11.5318 15.8189 11.6442C15.788 11.7566 15.7802 11.8741 15.7962 11.9896V11.9851C15.7535 12.5078 15.7393 13.0324 15.7534 13.5566V13.5375V14.8357C15.7854 14.9907 15.7744 15.1515 15.7217 15.3009C15.669 15.4502 15.5765 15.5825 15.4541 15.6836L15.453 15.6847C14.8829 15.9399 14.2559 16.043 13.6336 15.9837L13.6483 15.9848C11.9448 15.9571 10.2814 15.4659 8.83817 14.5646L8.87755 14.587C7.21207 13.5888 5.78493 12.2415 4.69531 10.6388L4.66493 10.5918C3.60662 9.18648 2.67618 7.69014 1.88465 6.12048L1.80589 5.94799C1.27948 4.93104 0.816167 3.88294 0.418561 2.80958L0.351051 2.60237C0.167673 2.04481 0.0506061 1.46777 0.00225033 0.883074L0 0.855072C0 0.289068 0.334549 0.00606665 1.00365 0.00606665H3.96283C4.26197 -0.0170348 4.55887 0.0729506 4.79433 0.25808L4.79208 0.25584C5.01711 0.501133 5.18364 0.802429 5.26577 1.13845L5.26915 1.15189C5.75793 2.54563 6.35494 3.8994 7.05478 5.20091L6.9794 5.04746C7.48544 6.06994 8.09748 7.03696 8.80554 7.93273L8.77966 7.89801C9.37975 8.63128 9.84782 8.99791 10.1839 8.99791L10.2199 8.99903C10.299 8.99915 10.3767 8.9785 10.4453 8.93917C10.5138 8.89984 10.5707 8.84322 10.6103 8.77502L10.6114 8.77278C10.7185 8.49188 10.7612 8.19071 10.7363 7.89129V7.89801V3.5533C10.7156 3.06064 10.5931 2.57753 10.3763 2.13418L10.3853 2.15546C10.2535 1.87393 10.0831 1.61196 9.87895 1.37702L9.88232 1.3815C9.69372 1.19394 9.57099 0.950773 9.5324 0.688183L9.53127 0.681463C9.53127 0.491052 9.61903 0.319683 9.75631 0.207677L9.75743 0.206557C9.89881 0.0779606 10.0835 0.00681959 10.275 0.00718663H14.9489C15.0663 -0.0068528 15.1853 0.00854145 15.2952 0.0519692C15.405 0.095397 15.5022 0.16548 15.5779 0.25584L15.579 0.25696C15.7211 0.518354 15.7833 0.815424 15.7579 1.11157V1.10597V6.90004C15.7405 7.12853 15.7939 7.35683 15.911 7.55415L15.9087 7.54967C15.9498 7.61105 16.0056 7.66136 16.0709 7.69614C16.1363 7.73092 16.2093 7.74909 16.2834 7.74904C16.4731 7.73656 16.6572 7.67392 16.8145 7.56759L16.8111 7.56984C17.1156 7.36076 17.3815 7.12144 17.6088 6.85188L17.6133 6.84628C18.3085 6.06335 18.9317 5.21992 19.4755 4.32614L19.5194 4.24774C19.9064 3.6093 20.325 2.82302 20.7042 2.01545L20.7739 1.85081L21.2757 0.851712C21.3638 0.593182 21.5341 0.370297 21.761 0.216874C21.9878 0.063451 22.2587 -0.0121343 22.5326 0.0015862H22.5292H25.4895C26.2891 0.0015862 26.5891 0.367846 26.3896 1.10037H26.3885Z"
                    class="fill-md3-primary"
                  />
                </svg>
                <span>ВКонтакте</span>
              </NuxtLink>

              <div class="w-px h-6 bg-md3-outline"></div>

              <NuxtLink
                target="_blank"
                external
                to="https://t.me/laura_tour"
                class="flex items-center gap-2.5 text-md3-onSurface hover:text-md3-primary transition-colors duration-200"
              >
                <svg
                  width="19"
                  height="16"
                  viewBox="0 0 19 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M15.4425 14.951V14.9492L15.4591 14.9097L18.2115 1.03268V0.988627C18.2115 0.64262 18.083 0.340666 17.8059 0.159861C17.5626 0.00108267 17.2827 -0.00993075 17.0863 0.00475392C16.9035 0.0214326 16.7231 0.0583708 16.5485 0.114889C16.4739 0.138669 16.4004 0.165615 16.3282 0.195655L16.3163 0.200244L0.970789 6.22004L0.966201 6.22188C0.919186 6.23684 0.873454 6.25556 0.82945 6.27786C0.720374 6.32702 0.615675 6.38535 0.516482 6.45224C0.319157 6.58808 -0.05622 6.90747 0.00710765 7.41409C0.0594218 7.83444 0.348526 8.1006 0.544016 8.23919C0.659146 8.32047 0.783254 8.38822 0.913887 8.4411L0.943256 8.45395L0.952434 8.4567L0.958858 8.45946L3.64432 9.36348C3.63453 9.53236 3.65197 9.70215 3.69663 9.87286L5.0412 14.9749C5.11465 15.253 5.27337 15.5011 5.49507 15.6844C5.71676 15.8676 5.9903 15.9769 6.27726 15.9967C6.56422 16.0166 6.85019 15.946 7.095 15.795C7.33982 15.644 7.53118 15.4201 7.64222 15.1548L9.74213 12.9098L13.3481 15.6742L13.3995 15.6962C13.7272 15.8394 14.0328 15.8844 14.3127 15.8468C14.5927 15.8082 14.8148 15.6907 14.9818 15.5577C15.1751 15.4011 15.3291 15.2015 15.4315 14.9749L15.4389 14.9593L15.4416 14.9538L15.4425 14.951ZM5.02743 9.52226C5.01254 9.46565 5.01608 9.40577 5.03754 9.3513C5.05899 9.29684 5.09724 9.25063 5.14674 9.21939L14.2522 3.4373C14.2522 3.4373 14.7882 3.11148 14.7689 3.4373C14.7689 3.4373 14.8643 3.4942 14.5771 3.76128C14.3054 4.01551 8.08735 10.0188 7.45774 10.6264C7.42357 10.661 7.39919 10.7041 7.38707 10.7512L6.372 14.6243L5.02743 9.52226Z"
                    class="fill-md3-primary"
                  />
                </svg>
                <span>Telegram</span>
              </NuxtLink>
            </div>

            <v-chip
              href="https://t.me/homelander025"
              external
              color="primary"
              variant="flat"
              class="mb-4 lg:mb-0"
              :prepend-icon="mdiWrenchCogOutline"
              rel="nofollow"
            >
              Создание сайта
            </v-chip>
          </div>
        </div>

        <!-- Site Map -->
        <div class="footer-section order-3 lg:order-2">
          <h3 class="text-md3-onSurface font-medium mb-4 lg:mb-6">Карта сайта</h3>
          <div class="flex flex-wrap gap-x-6 gap-y-4">
            <NuxtLink
              to="/public"
              class="text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200 cursor-pointer"
              >Главная</NuxtLink
            >
            <NuxtLink
              to="/search"
              class="text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200 cursor-pointer"
              >Поиск</NuxtLink
            >
            <NuxtLink
              rel="nofollow"
              to="/favorites"
              class="text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200 cursor-pointer"
              >Избранное</NuxtLink
            >
            <NuxtLink
              to="/help"
              class="text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200 cursor-pointer"
              >Помощь</NuxtLink
            >
            <NuxtLink
              to="/contacts"
              class="text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200 cursor-pointer"
              >Контакты и реквизиты</NuxtLink
            >
            <p
              class="text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200 cursor-pointer"
              @click="gotToLK"
            >
              Личный кабинет
            </p>
          </div>
        </div>

        <!-- Contacts -->
        <div class="footer-section order-2 lg:order-3 mb-8 lg:mb-0">
          <div class="space-y-4">
            <NuxtLink
              class="flex items-center gap-2 text-md3-onSurface hover:text-md3-primary transition-colors duration-200"
              external
              to="tel:/+79409976702"
            >
              <v-icon class="text-md3-primary" :icon="mdiPhoneOutline"></v-icon>
              <div>
                <div class="text-xs text-md3-onSurfaceVariant">Служба поддержки</div>
                <div class="text-md3-onSurface">+7 (940) 997-67-02</div>
              </div>
            </NuxtLink>

            <div class="flex items-center gap-2">
              <v-icon class="text-md3-primary" :icon="mdiMapMarkerOutline"></v-icon>
              <div>
                <div class="text-xs text-md3-onSurfaceVariant">Адрес</div>
                <div class="text-md3-onSurface">г. Гудаута, Очамчирская 90</div>
              </div>
            </div>

            <NuxtLink
              class="flex items-center gap-2 text-md3-onSurface hover:text-md3-primary transition-colors duration-200"
              external
              to="mailto:lana.2015lana@mail.ru"
            >
              <v-icon class="text-md3-primary" :icon="mdiEmailOutline"></v-icon>
              <div>
                <div class="text-xs text-md3-onSurfaceVariant">Почта</div>
                <div class="text-md3-onSurface">lana.2015lana@mail.ru</div>
              </div>
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Bottom section -->
      <v-divider class="mt-4 border-md3-outline" />
      <div class="mt-4 grid gap-4 lg:grid-cols-[40%_60%] lg:items-center">
        <div class="space-y-1">
          <p class="text-md3-onSurfaceVariant">© 2022-2026 Аура Тур</p>
          <p class="text-sm text-md3-onSurfaceVariant">
            Сайт носит информационный характер. Итоговые условия бронирования и стоимость
            подтверждаются индивидуально.
          </p>
        </div>
        <div class="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:justify-end lg:gap-6">
          <NuxtLink
            to="/obrabotka-personalnyh-dannyh"
            class="text-sm text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200"
            >Политика обработки персональных данных</NuxtLink
          >
          <NuxtLink
            to="/polzovatelskoe-soglashenie"
            class="text-sm text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200"
            >Пользовательское соглашение</NuxtLink
          >
          <NuxtLink
            to="/pravovaya-informaciya"
            class="text-sm text-md3-onSurfaceVariant hover:text-md3-primary transition-colors duration-200"
            >Правовая информация</NuxtLink
          >
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
  /* Mobile order adjustments */
  @media (max-width: 1023px) {
    .footer-section:nth-child(1) {
      order: 1;
    } /* Logo and social */
    .footer-section:nth-child(2) {
      order: 3;
    } /* Site map */
    .footer-section:nth-child(3) {
      order: 2;
    } /* Contacts */
  }
</style>
