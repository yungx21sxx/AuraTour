<template>
  <transition name="slide-fade">
    <div v-if="isMenuVisible && !disabled" class="header-wrapper">
      <MenuMain />
    </div>
  </transition>
</template>

<script setup>
  import MenuMain from './MenuMain.vue';

  const isMenuVisible = ref(false);
  let lastScrollY = 0;

  const route = useRoute();

  const disabled = computed(
    () => route.fullPath.includes('listing') || route.fullPath.includes('hotel'),
  );

  const handleScroll = () => {
    // Vuetify fixes the document while a dialog is open, temporarily resetting scrollY.
    if (document.documentElement.classList.contains('v-overlay-scroll-blocked')) {
      return;
    }

    const currentScrollY = window.scrollY;

    // Показываем меню, если скроллим вниз и скрываем только при старте страницы
    if (currentScrollY > lastScrollY && currentScrollY > 300) {
      isMenuVisible.value = true;
    } else if (currentScrollY < 100) {
      isMenuVisible.value = false;
    }

    lastScrollY = currentScrollY;
  };

  onMounted(() => {
    window.addEventListener('scroll', handleScroll);
  });

  onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll);
  });

  const defaultThemeColor = '#ffffff'; // или цвет вашей темы по умолчанию
  const menuThemeColor = '#375586'; // нужный цвет, когда меню открыто

  watch(isMenuVisible, (visible) => {
    const metaTag = document.querySelector('meta[name="theme-color"]');
    if (!metaTag) return;

    metaTag.setAttribute('content', visible ? menuThemeColor : defaultThemeColor);
  });
</script>

<style scoped lang="scss">
  .header-wrapper {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    padding: 8px 0;
    @media screen and (max-width: 730px) {
      padding: 4px 0;
    }
    @apply bg-md3-onSecondary shadow-2xl;
    //box-shadow: 0px 2px 10px rgba(0, 0, 0, 0.1);
    z-index: 1000;
    transition: transform 0.3s ease-in-out;
  }

  .slide-fade-enter-active,
  .slide-fade-leave-active {
    transition:
      transform 0.3s ease-in-out,
      opacity 0.3s ease-in-out;
  }

  .slide-fade-enter-from,
  .slide-fade-leave-to {
    transform: translateY(-100%);
    opacity: 0;
  }

  .slide-fade-enter-to {
    transform: translateY(0);
    opacity: 1;
  }
</style>
