<template>
  <nav class="w-full overflow">
    <v-tabs
      v-model="activeSectionId"
      color="primary"
      align-tabs="start"
    >
      <v-tab
        v-for="(link, index) in computedLinks"
        :key="index"
        :value="link.id"
        @click.prevent="scrollToSection(link.id)"
      >
        {{ link.name }}
      </v-tab>
    </v-tabs>
  </nav>
</template>

<script lang="ts" setup>
  import { onBeforeUnmount, onMounted, ref } from 'vue';
  import useListing from '~/modules/Listing/composables/useListing';

  const { listing, listingSourceType } = useListing();

  interface Link {
    name: string;
    id: string;
    enable: boolean;
  }

  const links: Link[] = [
    {
      name: 'Фото',
      id: 'gallery',
      enable: true,
    },
    {
      name: 'Номера',
      id: 'rooms',
      enable: listingSourceType.value === 'MANUAL' ? listing.value.isHotelType : true,
    },
    {
      name: 'Описание',
      id: 'description',
      enable: true,
    },
    {
      name: 'Правила',
      id: 'rules',
      enable: true,
    },
    {
      name: 'На карте',
      id: 'map',
      enable: true,
    },
    // {
    // 	name: 'Отзывы',
    // 	id: 'reviews',
    // 	enable: true,
    // },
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
        scrollContainer.scrollTo({
          top: elementPosition,
          behavior: 'smooth',
        });
      } else {
        window.scrollTo({
          top: elementPosition,
          behavior: 'smooth',
        });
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
      const activeLink = navRef.querySelector('.v-tab--selected') as HTMLElement | null;
      if (activeLink) {
        const navRect = navRef.getBoundingClientRect();
        const linkRect = activeLink.getBoundingClientRect();

        const offset = linkRect.left - navRect.left;
        const scrollPosition = navRef.scrollLeft + offset - navRect.width / 2 + linkRect.width / 2;

        navRef.scrollTo({
          left: scrollPosition,
          behavior: 'smooth',
        });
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
