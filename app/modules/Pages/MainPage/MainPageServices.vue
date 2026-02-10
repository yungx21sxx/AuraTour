<script setup lang="ts">
  import { mdiHeart, mdiShield, mdiStar } from '@mdi/js';
  import ConsultSubmitModal from '~/modules/Common/ConsultSubmitModal.vue';
  import TelegramIcon from '~/modules/Listing/icons/TelegramIcon.vue';
  import AccessIcon from '~/modules/Pages/About/icons/AccessIcon.vue';
  import ConsultIcon from '~/modules/Pages/About/icons/ConsultIcon.vue';
  import TransferIcon from '~/modules/Pages/About/icons/TransferIcon.vue';
  import VTitle from '~/modules/Common/UI/VTitle.vue';

  const consultModal = ref(false);

  // Animation refs
  const servicesRef = ref<HTMLElement | null>(null);

  // Intersection Observer for animations
  onMounted(() => {
    if (servicesRef.value) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('animate-fade-in-up');
            }
          });
        },
        { threshold: 0.2 },
      );

      observer.observe(servicesRef.value);

      onUnmounted(() => {
        observer.disconnect();
      });
    }
  });
</script>

<template>
  <section class="main-services-section relative overflow-hidden">
    <!-- Services Grid -->
    <section ref="servicesRef" class="mb-8 md:mb-12 mt-8 md:mt-12">
      <header class="relative text-center md:mb-8">
        <VTitle
          title="Наши услуги"
          text="Полный спектр услуг для вашего комфортного отдыха"
          font-size="xl"
          align="center"
        />
      </header>

      <ul
        class="grid gap-8 [grid-template-columns:repeat(auto-fit,minmax(350px,1fr))] max-md:gap-6 max-md:[grid-template-columns:1fr]"
      >
        <li
          class="gradient-card group relative overflow-hidden rounded-3xl p-8 text-center transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-2"
        >
          <div class="relative mb-6 inline-block">
            <AccessIcon
              class="relative z-10 h-16 w-16 transition-all duration-300 group-hover:rotate-[5deg] group-hover:scale-110"
            />
            <div
              class="icon-glow absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 scale-75 rounded-full opacity-0 transition-all duration-300 group-hover:scale-150 group-hover:opacity-100"
            ></div>
          </div>
          <h3
            class="mb-4 text-[20px] md:text-[22px] font-semibold leading-[1.3] text-[color:var(--md3-onSurface)]"
          >
            Персональный подбор жилья
          </h3>
          <p class="mb-6 text-base leading-6 text-[color:var(--md3-onSurfaceVariant)]">
            Поможем найти идеальное место для отдыха с учетом всех ваших пожеланий
          </p>
          <div class="flex flex-wrap justify-center gap-4">
            <div
              class="flex items-center gap-1.5 rounded-full bg-[color:var(--md3-primaryContainer)] px-3 py-2 text-sm font-medium text-[color:var(--md3-onPrimaryContainer)]"
            >
              <v-icon :icon="mdiStar" size="16" class="text-[color:var(--md3-primary)]" />
              <span>800+ вариантов</span>
            </div>
            <div
              class="flex items-center gap-1.5 rounded-full bg-[color:var(--md3-primaryContainer)] px-3 py-2 text-sm font-medium text-[color:var(--md3-onPrimaryContainer)]"
            >
              <v-icon :icon="mdiShield" size="16" class="text-[color:var(--md3-primary)]" />
              <span>Проверенное жилье</span>
            </div>
          </div>
        </li>

        <li
          class="gradient-card group relative overflow-hidden rounded-3xl p-8 text-center transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-2"
        >
          <div class="relative mb-6 inline-block">
            <TransferIcon
              class="relative z-10 h-16 w-16 transition-all duration-300 group-hover:rotate-[5deg] group-hover:scale-110"
            />
            <div
              class="icon-glow absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 scale-75 rounded-full opacity-0 transition-all duration-300 group-hover:scale-150 group-hover:opacity-100"
            ></div>
          </div>
          <h3
            class="mb-4 text-[20px] md:text-[22px] font-semibold leading-[1.3] text-[color:var(--md3-onSurface)]"
          >
            Трансферы и экскурсии
          </h3>
          <p class="mb-6 text-base leading-6 text-[color:var(--md3-onSurfaceVariant)]">
            Организуем трансферы и экскурсии через наших надежных партнеров
          </p>
          <div class="flex flex-wrap justify-center gap-4">
            <div
              class="flex items-center gap-1.5 rounded-full bg-[color:var(--md3-primaryContainer)] px-3 py-2 text-sm font-medium text-[color:var(--md3-onPrimaryContainer)]"
            >
              <v-icon :icon="mdiStar" size="16" class="text-[color:var(--md3-primary)]" />
              <span>Комфортные авто</span>
            </div>
            <div
              class="flex items-center gap-1.5 rounded-full bg-[color:var(--md3-primaryContainer)] px-3 py-2 text-sm font-medium text-[color:var(--md3-onPrimaryContainer)]"
            >
              <v-icon :icon="mdiHeart" size="16" class="text-[color:var(--md3-primary)]" />
              <span>Авторские маршруты</span>
            </div>
          </div>
        </li>

        <li
          class="gradient-card group relative overflow-hidden rounded-3xl p-8 text-center transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-2"
        >
          <div class="relative mb-6 inline-block">
            <ConsultIcon
              class="relative z-10 h-16 w-16 transition-all duration-300 group-hover:rotate-[5deg] group-hover:scale-110"
            />
            <div
              class="icon-glow absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 scale-75 rounded-full opacity-0 transition-all duration-300 group-hover:scale-150 group-hover:opacity-100"
            ></div>
          </div>
          <h3
            class="mb-4 text-[20px] md:text-[22px] font-semibold leading-[1.3] text-[color:var(--md3-onSurface)]"
          >
            Бесплатные консультации
          </h3>
          <p class="mb-6 text-base leading-6 text-[color:var(--md3-onSurfaceVariant)]">
            Бесплатные советы по всем вопросам: куда сходить, что посмотреть
          </p>
          <div class="flex flex-wrap justify-center gap-4">
            <div
              class="flex items-center gap-1.5 rounded-full bg-[color:var(--md3-primaryContainer)] px-3 py-2 text-sm font-medium text-[color:var(--md3-onPrimaryContainer)]"
            >
              <v-icon :icon="mdiStar" size="16" class="text-[color:var(--md3-primary)]" />
              <span>24/7 поддержка</span>
            </div>
            <div
              class="flex items-center gap-1.5 rounded-full bg-[color:var(--md3-primaryContainer)] px-3 py-2 text-sm font-medium text-[color:var(--md3-onPrimaryContainer)]"
            >
              <v-icon :icon="mdiShield" size="16" class="text-[color:var(--md3-primary)]" />
              <span>Экспертные советы</span>
            </div>
          </div>
        </li>
      </ul>
    </section>
    <!-- Tour Banner -->
    <section class="mb-8 md:mb-12">
      <div
        class="tour-banner modern-banner relative grid items-center gap-[60px] overflow-hidden rounded-[32px] p-[60px] [grid-template-columns:1fr_300px] max-lg:grid-cols-1 max-lg:gap-10 max-lg:text-center max-md:rounded-[24px] max-md:px-6 max-md:py-10"
      >
        <article class="relative z-10">
          <header class="mb-6">
            <div
              class="mb-4 inline-block rounded-full border border-white/10 bg-white/20 px-4 py-2 text-sm font-semibold text-white backdrop-blur-[10px]"
            >
              <span>✨ Эксклюзивно</span>
            </div>
            <h2 class="text-[clamp(28px,4vw,40px)] font-bold leading-tight text-white">
              Авторские туры по Абхазии
            </h2>
          </header>

          <p class="mb-8 max-w-[600px] text-base md:text-lg leading-7 text-white/90 max-lg:mx-auto">
            Полностью организуем ваш отдых: от встречи в аэропорту до проживания и экскурсий.
            Подпишитесь на наш Телеграм-канал, чтобы первыми узнавать о новых турах и предложениях.
          </p>

          <div class="mb-10 flex flex-wrap gap-6 max-md:justify-center">
            <div class="flex items-center gap-2 text-base font-medium text-white">
              <v-icon :icon="mdiStar" class="text-white/80" />
              <span>Персональные маршруты</span>
            </div>
            <div class="flex items-center gap-2 text-base font-medium text-white">
              <v-icon :icon="mdiShield" class="text-white/80" />
              <span>Полное сопровождение</span>
            </div>
            <div class="flex items-center gap-2 text-base font-medium text-white">
              <v-icon :icon="mdiHeart" class="text-white/80" />
              <span>Незабываемые впечатления</span>
            </div>
          </div>

          <v-btn
            class="!h-14 !rounded-2xl !px-8 !text-base !font-semibold !normal-case bg-white text-[#667eea] shadow-[0_8px_32px_rgba(0,0,0,0.2)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_12px_40px_rgba(0,0,0,0.25)]"
            color="white"
            elevation="8"
            href="https://t.me/laura_tour"
            target="_blank"
            external
            size="large"
          >
            <template #prepend>
              <TelegramIcon class="h-5 w-5" />
            </template>
            Подписаться на канал
          </v-btn>
        </article>

        <figure class="relative h-[200px] max-lg:hidden">
          <div class="relative h-full w-full">
            <div class="floating-elements">
              <div class="floating-element element-1"></div>
              <div class="floating-element element-2"></div>
              <div class="floating-element element-3"></div>
            </div>
          </div>
        </figure>
      </div>
    </section>

    <ConsultSubmitModal v-model="consultModal" />
  </section>
</template>

<style scoped lang="scss">
  .main-services-section {
    overflow: hidden;
    position: relative;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background:
        radial-gradient(circle at 20% 80%, rgba(var(--md3-primary-rgb), 0.05) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(var(--md3-secondary-rgb), 0.05) 0%, transparent 50%);
      pointer-events: none;
    }
  }

  .header-decoration {
    width: 60px;
    height: 4px;
    background: linear-gradient(90deg, var(--md3-primary), var(--md3-secondary));
    border-radius: 2px;
    margin: 0 auto 16px;
  }

  .section-title {
    font-size: clamp(28px, 5vw, 38px);
    font-weight: 700;
    color: var(--md3-onBackground);
    margin-bottom: 16px;
    background: linear-gradient(135deg, var(--md3-onBackground) 0%, var(--md3-primary) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .gradient-card {
    background: linear-gradient(
      145deg,
      var(--md3-surfaceContainer) 0%,
      var(--md3-surface) 50%,
      var(--md3-surfaceContainerHigh) 100%
    );
    border: 1px solid var(--md3-outlineVariant);
    box-shadow:
      0 8px 32px rgba(0, 0, 0, 0.08),
      0 1px 8px rgba(0, 0, 0, 0.04);
  }

  .icon-glow {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) scale(0.8);
    width: 80px;
    height: 80px;
    background: radial-gradient(circle, rgba(var(--md3-primary-rgb), 0.2) 0%, transparent 70%);
    border-radius: 50%;
    opacity: 0;
    transition: all 0.3s ease;
  }

  .tour-banner {
    position: relative;
    border-radius: 32px;
    padding: 60px;
    overflow: hidden;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);

    @media (max-width: 768px) {
      padding: 40px 24px;
      border-radius: 24px;
    }
  }

  .modern-banner {
    display: grid;
    grid-template-columns: 1fr 300px;
    gap: 60px;
    align-items: center;

    @media (max-width: 1024px) {
      grid-template-columns: 1fr;
      gap: 40px;
      text-align: center;
    }

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background:
        radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
        radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.05) 0%, transparent 50%);
    }
  }

  .floating-elements {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
  }

  .floating-element {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
    backdrop-filter: blur(10px);

    &.element-1 {
      width: 80px;
      height: 80px;
      top: 20%;
      left: 20%;
      animation: float 6s ease-in-out infinite;
    }

    &.element-2 {
      width: 60px;
      height: 60px;
      top: 60%;
      right: 30%;
      animation: float 8s ease-in-out infinite reverse;
    }

    &.element-3 {
      width: 40px;
      height: 40px;
      bottom: 20%;
      left: 60%;
      animation: float 7s ease-in-out infinite;
    }
  }

  @keyframes float {
    0%,
    100% {
      transform: translateY(0px) rotate(0deg);
    }
    50% {
      transform: translateY(-20px) rotate(180deg);
    }
  }

  .animate-fade-in-up {
    animation: fadeInUp 0.8s ease-out forwards;
  }

  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(30px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
</style>
