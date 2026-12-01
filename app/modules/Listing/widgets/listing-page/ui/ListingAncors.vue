<template>
  <nav id="nav" class="w-full overflow-x-auto overflow-y-hidden">
    <div class="flex gap-1 border-b border-neutral-300">
      <button
        v-for="(link, index) in computedLinks"
        :key="index"
        type="button"
        class="shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors"
        :class="
          activeSectionId === link.id
            ? 'border-primary-700 text-primary-700'
            : 'border-transparent text-secondary-500 hover:text-primary-700'
        "
        @click.prevent="scrollToSection(link.id)"
      >
        {{ link.name }}
      </button>
    </div>
  </nav>
</template>

<script lang="ts" setup>
  import { onBeforeUnmount, onMounted, ref } from 'vue';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const { listing, listingSourceType } = useListing();

  interface Link {
    name: string;
    id: string;
    enable: boolean;
  }

  const links: Link[] = [
    { name: 'Фото', id: 'gallery', enable: true },
    {
      name: 'Номера',
      id: 'rooms',
      enable: listingSourceType.value === 'ALEAN' || Boolean(listing.value?.isHotelType),
    },
    { name: 'Описание', id: 'description', enable: true },
    { name: 'Отзывы', id: 'reviews', enable: true },
    { name: 'Правила', id: 'rules', enable: true },
    { name: 'На карте', id: 'map', enable: true },
  ];

  const computedLinks = computed(() => links.filter((link) => link.enable));

  const activeSectionId = ref('gallery');
  const isMobile = ref(false);

  const checkIsMobile = () => {
    isMobile.value = window.innerWidth <= 768;
  };

  const scrollToSection = (id: string) => {
    const element: HTMLElement | null = document.getElementById(id);
    const scrollContainer: HTMLElement | null = document.querySelector('.modal-content');
    if (element) {
      const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
      if (scrollContainer) {
        scrollContainer.scrollTo({ top: elementPosition, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: elementPosition, behavior: 'smooth' });
      }
    }
  };

  const onScroll = () => {
    const scrollPosition = window.pageYOffset + window.innerHeight / 2;

    for (const link of computedLinks.value) {
      const section = document.getElementById(link.id);
      if (section) {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;

        if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
          if (activeSectionId.value !== link.id) {
            activeSectionId.value = link.id;
            scrollNavToActiveLink();
          }
          break;
        }
      }
    }
  };

  const scrollNavToActiveLink = () => {
    const navRef = document.getElementById('nav');
    if (navRef) {
      const buttons = navRef.querySelectorAll('button');
      const activeLink = Array.from(buttons).find((btn) =>
        btn.classList.contains('border-primary-700'),
      ) as HTMLElement | null;
      if (activeLink) {
        const navRect = navRef.getBoundingClientRect();
        const linkRect = activeLink.getBoundingClientRect();
        const offset = linkRect.left - navRect.left;
        const scrollPosition = navRef.scrollLeft + offset - navRect.width / 2 + linkRect.width / 2;
        navRef.scrollTo({ left: scrollPosition, behavior: 'smooth' });
      }
    }
  };

  onMounted(() => {
    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    window.addEventListener('scroll', onScroll);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', checkIsMobile);
    window.removeEventListener('scroll', onScroll);
  });
</script>

<style scoped></style>