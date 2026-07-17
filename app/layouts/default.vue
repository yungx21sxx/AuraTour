<template>
  <div>
    <div v-if="!disableMenu" class="pt-2 md:pt-4">
      <MenuMain />
    </div>
    <MenuFixed />
    <div class="main">
      <slot />
    </div>
    <CFooter />

    <ClientOnly>
      <teleport to="body">
        <v-slide-x-reverse-transition>
          <v-sheet
            v-if="cookieBannerVisible"
            class="cookie-banner"
            color="surface"
            border
            elevation="8"
            rounded="xl"
          >
            <div class="cookie-banner__content">
              <div class="cookie-banner__title">Файлы cookie</div>
              <p class="cookie-banner__text">
                Нажимая кнопку «Согласен», вы даете согласие на обработку файлов cookie и
                пользовательских данных в соответствии с требованиями законодательства РФ, включая
                Федеральный закон № 152-ФЗ «О персональных данных», в целях обеспечения корректной
                работы сайта, сохранения настроек и улучшения сервиса.
              </p>
              <v-btn color="primary" rounded="lg" block @click="acceptCookies">Согласен</v-btn>
            </div>
          </v-sheet>
        </v-slide-x-reverse-transition>
      </teleport>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
  import MenuFixed from '~/common/ui/menu/components/MenuFixed.vue';
  import CFooter from '~/common/ui/base/CFooter.vue';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';

  const COOKIE_BANNER_STORAGE_KEY = 'cookie-consent-state';
  const cookieBannerVisible = ref(false);
  const route = useRoute();

  onMounted(() => {
    const storedValue = localStorage.getItem(COOKIE_BANNER_STORAGE_KEY);
    if (!storedValue) {
      localStorage.setItem(COOKIE_BANNER_STORAGE_KEY, 'shown');
      cookieBannerVisible.value = true;
      return;
    }

    cookieBannerVisible.value = false;
  });

  const disableMenu = computed(() => {
    return ['/', '/about', '/booking/hotel', '/booking/listing', '/sdat-zhile'].includes(
      route.path,
    );
  });

  function acceptCookies() {
    localStorage.setItem(COOKIE_BANNER_STORAGE_KEY, 'accepted');
    cookieBannerVisible.value = false;
  }
</script>

<style lang="scss">
  .main {
    min-height: calc(100svh - 56px - 270px);
  }

  .cookie-banner {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 1200;
    width: min(360px, calc(100vw - 32px));
  }

  .cookie-banner__content {
    padding: 20px;
  }

  .cookie-banner__title {
    margin-bottom: 10px;
    font-size: 16px;
    font-weight: 700;
    color: rgb(var(--md3-onSurface));
  }

  .cookie-banner__text {
    margin-bottom: 16px;
    font-size: 14px;
    line-height: 1.55;
    color: rgb(var(--md3-onSurfaceVariant));
  }

  @media (max-width: 768px) {
    .cookie-banner {
      right: 16px;
      bottom: 16px;
      width: calc(100vw - 24px);
    }
  }
</style>
