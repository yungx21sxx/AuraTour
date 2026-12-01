<template>
  <div>
    <div v-if="!disableMenu" class="bg-primary-700 py-1 md:py-3">
      <MenuMain variant="light" />
    </div>
    <MenuFixed />
    <div class="main">
      <slot />
    </div>
    <CFooter />

    <ClientOnly>
      <Teleport to="body">
        <Transition name="cookie-slide">
          <div
            v-if="cookieBannerVisible"
            class="cookie-banner rounded-2xl border border-neutral-300 bg-neutral-50 shadow-lg"
          >
            <div class="cookie-banner__content">
              <div class="cookie-banner__title">Файлы cookie</div>
              <p class="cookie-banner__text">
                Нажимая кнопку «Согласен», вы даете согласие на обработку файлов cookie и
                пользовательских данных в соответствии с требованиями законодательства РФ, включая
                Федеральный закон № 152-ФЗ «О персональных данных», в целях обеспечения корректной
                работы сайта, сохранения настроек и улучшения сервиса.
              </p>
              <UButton color="primary" block class="rounded-xl" @click="acceptCookies">
                Согласен
              </UButton>
            </div>
          </div>
        </Transition>
      </Teleport>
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
    return ['/', '/about', '/sdat-zhile'].includes(route.path);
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
    color: var(--secondary-900);
  }

  .cookie-banner__text {
    margin-bottom: 16px;
    font-size: 14px;
    line-height: 1.55;
    color: var(--secondary-500);
  }

  .cookie-slide-enter-active,
  .cookie-slide-leave-active {
    transition:
      transform 0.2s ease,
      opacity 0.2s ease;
  }

  .cookie-slide-enter-from,
  .cookie-slide-leave-to {
    opacity: 0;
    transform: translateX(16px);
  }

  @media (max-width: 768px) {
    .cookie-banner {
      right: 16px;
      bottom: 16px;
      width: calc(100vw - 24px);
    }
  }
</style>
