<script setup lang="ts">
import AuthModal from '~/modules/Auth/components/AuthModal.vue'
import BurgerMenuModal from '~/common/ui/menu/components/BurgerMenuModal.vue'
import {
  catalogScrollY,
  isCatalogPath,
  isListingPath,
  listingFromCatalog
} from '~/common/navigation/listingFromCatalog'
const { isMobile } = useDevice()
const router = useRouter()
const slideBack = ref(false)
const transitionName = ref<false | 'listing-forward' | 'listing-back'>(false)

if (import.meta.client) {
  window.addEventListener('popstate', () => {
    slideBack.value = true
  }, true)
}

router.beforeEach((to, from) => {
  const toListing = isListingPath(to.path)
  const fromListing = isListingPath(from.path)

  // Смена query на той же странице объекта не должна гасить «Назад» и слайд.
  if (toListing && fromListing)
    return

  const fromCatalog = isCatalogPath(from.path)
  const back = slideBack.value
  slideBack.value = false

  if (toListing) {
    if (fromCatalog)
      catalogScrollY.value = window.scrollY
    listingFromCatalog.value = fromCatalog || listingFromCatalog.value
  }

  const openedFromCatalog = listingFromCatalog.value
  const slide = isMobile && (
    (toListing && (fromCatalog || openedFromCatalog))
    || (fromListing && back && openedFromCatalog && !toListing)
  )
  const transition = slide
    ? { name: back ? 'listing-back' : 'listing-forward' }
    : false
  transitionName.value = transition ? transition.name as 'listing-forward' | 'listing-back' : false
  to.meta.pageTransition = transition
  from.meta.pageTransition = transition

  if (fromListing && !toListing)
    listingFromCatalog.value = false
})

const pageTransition = computed(() => {
  if (!transitionName.value)
    return undefined
  return { name: transitionName.value }
})

onMounted(async () => {
  await import('v-calendar/style.css')
})
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator color="#AAC7FF" />
    <NuxtLayout>
      <NuxtPage :transition="pageTransition" />
      <AuthModal />
      <BurgerMenuModal />
    </NuxtLayout>
  </UApp>
</template>

<style>
  html {
    color-scheme: light;
  }
  body {
    transition: none !important;
  }

  .listing-forward-enter-active,
  .listing-forward-leave-active,
  .listing-back-enter-active,
  .listing-back-leave-active {
    transition: transform 0.32s cubic-bezier(0.32, 0.72, 0, 1);
  }

  .listing-forward-enter-from {
    transform: translateX(100%) !important;
  }

  .listing-forward-leave-to {
    transform: translateX(-24%) !important;
  }

  .listing-back-enter-from {
    transform: translateX(-24%) !important;
  }

  .listing-back-leave-to {
    transform: translateX(100%) !important;
  }

  .listing-forward-enter-active,
  .listing-back-leave-active {
    z-index: 2;
  }

  .listing-forward-leave-active,
  .listing-back-enter-active {
    z-index: 1;
  }

  .listing-forward-leave-active,
  .listing-back-leave-active {
    position: fixed;
    inset: 0;
    width: 100%;
    overflow: hidden;
    background: #fff;
  }

  @media (prefers-reduced-motion: reduce) {
    .listing-forward-enter-active,
    .listing-forward-leave-active,
    .listing-back-enter-active,
    .listing-back-leave-active {
      transition: none;
    }
  }
</style>
