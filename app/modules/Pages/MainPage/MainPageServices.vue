<script setup lang="ts">
import { mdiChevronRight, mdiStar, mdiHeart, mdiShield } from "@mdi/js";
import ConsultingIcon from "~/modules/Pages/MainPage/Icons/ConsultingIcon.vue";
import TransferIcon from "~/modules/Pages/About/icons/TransferIcon.vue";
import AccessIcon from "~/modules/Pages/About/icons/AccessIcon.vue";
import ConsultIcon from "~/modules/Pages/About/icons/ConsultIcon.vue";
import TelegramIcon from "~/modules/Listing/icons/TelegramIcon.vue";
import useAuthModal from "~/modules/Auth/composables/useAuthModal";
import ConsultSubmitModal from "~/modules/Common/ConsultSubmitModal.vue";

const { openAuthModal } = useAuthModal();
const consultModal = ref(false);

// Animation refs
const servicesRef = ref<HTMLElement | null>(null);
const promoRef = ref<HTMLElement | null>(null);
const tourRef = ref<HTMLElement | null>(null);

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
      { threshold: 0.2 }
    );
    
    observer.observe(servicesRef.value);
    
    onUnmounted(() => {
      observer.disconnect();
    });
  }
});
</script>

<template>
  <section class="" itemscope itemtype="https://schema.org/Organization">
    <meta itemprop="name" content="Аура Тур - услуги и предложения"/>
    
    <!-- Services Grid -->
    <div ref="servicesRef" class="services-container mt-20">
      <div class="section-header mb-12">
        <div class="header-decoration"></div>
        <h2 class="section-title" itemprop="name">Наши услуги</h2>
        <p class="section-subtitle">Полный спектр услуг для вашего комфортного отдыха</p>
      </div>
      
      <div class="services-grid" itemscope itemtype="https://schema.org/ItemList">
        <meta itemprop="name" content="Наши услуги"/>
        
        <div class="service-card gradient-card" itemscope itemtype="https://schema.org/Service">
          <div class="service-icon-wrapper">
            <AccessIcon class="service-icon"/>
            <div class="icon-glow"></div>
          </div>
          <h4 class="service-title" itemprop="name">Персональный подбор жилья</h4>
          <p class="service-description" itemprop="description">
            Поможем найти идеальное место для отдыха с учетом всех ваших пожеланий
          </p>
          <div class="service-features">
            <div class="feature-item">
              <v-icon :icon="mdiStar" size="16" class="feature-icon"/>
              <span>800+ вариантов</span>
            </div>
            <div class="feature-item">
              <v-icon :icon="mdiShield" size="16" class="feature-icon"/>
              <span>Проверенное жилье</span>
            </div>
          </div>
        </div>

        <div class="service-card gradient-card" itemscope itemtype="https://schema.org/Service">
          <div class="service-icon-wrapper">
            <TransferIcon class="service-icon"/>
            <div class="icon-glow"></div>
          </div>
          <h4 class="service-title" itemprop="name">Трансферы и экскурсии</h4>
          <p class="service-description" itemprop="description">
            Организуем трансферы и экскурсии через наших надежных партнеров
          </p>
          <div class="service-features">
            <div class="feature-item">
              <v-icon :icon="mdiStar" size="16" class="feature-icon"/>
              <span>Комфортные авто</span>
            </div>
            <div class="feature-item">
              <v-icon :icon="mdiHeart" size="16" class="feature-icon"/>
              <span>Авторские маршруты</span>
            </div>
          </div>
        </div>

        <div class="service-card gradient-card" itemscope itemtype="https://schema.org/Service">
          <div class="service-icon-wrapper">
            <ConsultIcon class="service-icon"/>
            <div class="icon-glow"></div>
          </div>
          <h4 class="service-title" itemprop="name">Бесплатные консультации</h4>
          <p class="service-description" itemprop="description">
            Бесплатные советы по всем вопросам: куда сходить, что посмотреть
          </p>
          <div class="service-features">
            <div class="feature-item">
              <v-icon :icon="mdiStar" size="16" class="feature-icon"/>
              <span>24/7 поддержка</span>
            </div>
            <div class="feature-item">
              <v-icon :icon="mdiShield" size="16" class="feature-icon"/>
              <span>Экспертные советы</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Promo Banners -->
<!--    <div ref="promoRef" class="promo-section" itemscope itemtype="https://schema.org/ItemList">-->
<!--      <meta itemprop="name" content="Акции и спецпредложения"/>-->
<!--      -->
<!--      <div class="promo-grid">-->
<!--        <div class="promo-card modern-glass" itemscope itemtype="https://schema.org/Offer">-->
<!--          <div class="promo-content">-->
<!--            <div class="promo-icon-wrapper">-->
<!--              <ConsultingIcon class="promo-icon"/>-->
<!--              <div class="promo-glow"></div>-->
<!--            </div>-->
<!--            <h3 itemprop="name" class="promo-title">Персональный подбор жилья</h3>-->
<!--            <p itemprop="description" class="promo-description">-->
<!--              Расскажем о всех доступных предложениях и подберем самое лучшее для вас-->
<!--            </p>-->
<!--            <v-btn -->
<!--              class="promo-btn primary-btn"-->
<!--              @click="consultModal = true"-->
<!--              variant="elevated"-->
<!--              size="large"-->
<!--            >-->
<!--              <span>Оставить заявку</span>-->
<!--              <template #append>-->
<!--                <v-icon :icon="mdiChevronRight" class="btn-icon"/>-->
<!--              </template>-->
<!--            </v-btn>-->
<!--          </div>-->
<!--          <div class="promo-decoration"></div>-->
<!--        </div>-->
<!--        -->
<!--        <div class="promo-card modern-glass" itemscope itemtype="https://schema.org/Offer">-->
<!--          <div class="promo-content">-->
<!--            <div class="promo-icon-wrapper">-->
<!--              <TransferIcon class="promo-icon"/>-->
<!--              <div class="promo-glow"></div>-->
<!--            </div>-->
<!--            <h3 itemprop="name" class="promo-title">Бесплатная экскурсия</h3>-->
<!--            <p itemprop="description" class="promo-description">-->
<!--              При бронировании жилья на срок от 10 дней, экскурсия в подарок-->
<!--            </p>-->
<!--            <v-btn -->
<!--              class="promo-btn secondary-btn"-->
<!--              itemprop="url" -->
<!--              to="/search" -->
<!--              external-->
<!--              variant="elevated"-->
<!--              size="large"-->
<!--            >-->
<!--              <span>Смотреть жилье</span>-->
<!--              <template #append>-->
<!--                <v-icon :icon="mdiChevronRight" class="btn-icon"/>-->
<!--              </template>-->
<!--            </v-btn>-->
<!--          </div>-->
<!--          <div class="promo-decoration secondary"></div>-->
<!--        </div>-->
<!--      </div>-->
<!--    </div>-->

    <!-- Tour Banner -->
    <div ref="tourRef" class="tour-banner-section">
      <div class="tour-banner modern-banner" itemscope itemtype="https://schema.org/Service">
        <div class="tour-content">
          <div class="tour-header">
            <div class="tour-badge">
              <span>✨ Эксклюзивно</span>
            </div>
            <h2 itemprop="name" class="tour-title">Авторские туры по Абхазии</h2>
          </div>
          
          <p itemprop="description" class="tour-description">
            Полностью организуем ваш отдых: от встречи в аэропорту до проживания и экскурсий.
            Подпишитесь на наш Телеграм-канал, чтобы первыми узнавать о новых турах и предложениях.
          </p>
          
          <div class="tour-features">
            <div class="tour-feature">
              <v-icon :icon="mdiStar" class="tour-feature-icon"/>
              <span>Персональные маршруты</span>
            </div>
            <div class="tour-feature">
              <v-icon :icon="mdiShield" class="tour-feature-icon"/>
              <span>Полное сопровождение</span>
            </div>
            <div class="tour-feature">
              <v-icon :icon="mdiHeart" class="tour-feature-icon"/>
              <span>Незабываемые впечатления</span>
            </div>
          </div>
          
          <v-btn 
            class="tour-btn telegram-btn"
            color="white" 
            elevation="8"
            href="https://t.me/laura_tour" 
            target="_blank" 
            external 
            itemprop="url"
            size="large"
          >
            <template #prepend>
              <TelegramIcon class="telegram-icon"/>
            </template>
            Подписаться на канал
          </v-btn>
        </div>
        
        <div class="tour-visual">
          <div class="tour-image-wrapper">
            <div class="floating-elements">
              <div class="floating-element element-1"></div>
              <div class="floating-element element-2"></div>
              <div class="floating-element element-3"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ConsultSubmitModal v-model="consultModal"/>
  </section>
</template>

<style scoped lang="scss">
.main-services-section {
  padding: 60px 0;
  background: linear-gradient(
    135deg,
    var(--md3-background) 0%,
    var(--md3-surfaceContainer) 100%
  );
  overflow: hidden;
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: radial-gradient(
      circle at 20% 80%,
      rgba(var(--md3-primary-rgb), 0.05) 0%,
      transparent 50%
    ),
    radial-gradient(
      circle at 80% 20%,
      rgba(var(--md3-secondary-rgb), 0.05) 0%,
      transparent 50%
    );
    pointer-events: none;
  }
}

.services-container {
  margin-bottom: 80px;
}

.section-header {
  text-align: center;
  position: relative;
  
  .header-decoration {
    width: 60px;
    height: 4px;
    background: linear-gradient(
      90deg,
      var(--md3-primary),
      var(--md3-secondary)
    );
    border-radius: 2px;
    margin: 0 auto 16px;
  }
}

.section-title {
  font-size: clamp(32px, 5vw, 42px);
  font-weight: 700;
  color: var(--md3-onBackground);
  margin-bottom: 16px;
  background: linear-gradient(
    135deg,
    var(--md3-onBackground) 0%,
    var(--md3-primary) 100%
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.section-subtitle {
  font-size: 18px;
  color: var(--md3-onSurfaceVariant);
  max-width: 600px;
  margin: 0 auto;
  line-height: 1.6;
}

.services-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: 32px;
  margin-top: 48px;
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}

.service-card {
  position: relative;
  border-radius: 24px;
  padding: 32px;
  text-align: center;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  
  &:hover {
    transform: translateY(-8px);
    
    .service-icon {
      transform: scale(1.1) rotate(5deg);
    }
    
    .icon-glow {
      opacity: 1;
      transform: scale(1.5);
    }
  }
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

.service-icon-wrapper {
  position: relative;
  display: inline-block;
  margin-bottom: 24px;
}

.service-icon {
  width: 64px;
  height: 64px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 2;
}

.icon-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.8);
  width: 80px;
  height: 80px;
  background: radial-gradient(
    circle,
    rgba(var(--md3-primary-rgb), 0.2) 0%,
    transparent 70%
  );
  border-radius: 50%;
  opacity: 0;
  transition: all 0.3s ease;
}

.service-title {
  font-size: 22px;
  font-weight: 600;
  color: var(--md3-onSurface);
  margin-bottom: 16px;
  line-height: 1.3;
}

.service-description {
  font-size: 16px;
  color: var(--md3-onSurfaceVariant);
  line-height: 1.6;
  margin-bottom: 24px;
}

.service-features {
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--md3-primaryContainer);
  color: var(--md3-onPrimaryContainer);
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
}

.feature-icon {
  color: var(--md3-primary);
}

.promo-section {
  margin-bottom: 80px;
}

.promo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 32px;
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}

.promo-card {
  position: relative;
  border-radius: 24px;
  padding: 40px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  
  &:hover {
    transform: translateY(-4px);
    
    .promo-decoration {
      transform: scale(1.1) rotate(10deg);
      opacity: 0.8;
    }
  }
}

.modern-glass {
  background: linear-gradient(
    135deg,
    rgba(var(--md3-surfaceContainer-rgb), 0.9) 0%,
    rgba(var(--md3-surface-rgb), 0.8) 100%
  );
  backdrop-filter: blur(20px);
  border: 1px solid rgba(var(--md3-outline-rgb), 0.2);
  box-shadow: 
    0 16px 40px rgba(0, 0, 0, 0.1),
    0 4px 16px rgba(0, 0, 0, 0.06);
}

.promo-content {
  position: relative;
  z-index: 2;
}

.promo-icon-wrapper {
  position: relative;
  display: inline-block;
  margin-bottom: 20px;
}

.promo-icon {
  width: 56px;
  height: 56px;
  transition: all 0.3s ease;
}

.promo-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80px;
  height: 80px;
  background: radial-gradient(
    circle,
    rgba(var(--md3-primary-rgb), 0.15) 0%,
    transparent 70%
  );
  border-radius: 50%;
  animation: pulse 2s infinite;
}

.promo-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--md3-onSurface);
  margin-bottom: 16px;
  line-height: 1.3;
}

.promo-description {
  font-size: 16px;
  color: var(--md3-onSurfaceVariant);
  line-height: 1.6;
  margin-bottom: 28px;
}

.promo-btn {
  border-radius: 16px !important;
  text-transform: none !important;
  font-weight: 600 !important;
  padding: 0 24px !important;
  height: 48px !important;
  
  .btn-icon {
    transition: transform 0.2s ease;
  }
  
  &:hover .btn-icon {
    transform: translateX(4px);
  }
}

.primary-btn {
  background: linear-gradient(
    135deg,
    var(--md3-primary) 0%,
    var(--md3-tertiary) 100%
  ) !important;
  color: white !important;
}

.secondary-btn {
  background: linear-gradient(
    135deg,
    var(--md3-secondary) 0%,
    var(--md3-primary) 100%
  ) !important;
  color: white !important;
}

.promo-decoration {
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200px;
  height: 200px;
  background: linear-gradient(
    135deg,
    rgba(var(--md3-primary-rgb), 0.1) 0%,
    rgba(var(--md3-tertiary-rgb), 0.05) 100%
  );
  border-radius: 50%;
  transform: scale(0.8);
  transition: all 0.4s ease;
  
  &.secondary {
    background: linear-gradient(
      135deg,
      rgba(var(--md3-secondary-rgb), 0.1) 0%,
      rgba(var(--md3-primary-rgb), 0.05) 100%
    );
  }
}

.tour-banner-section {
  margin-bottom: 40px;
}

.tour-banner {
  position: relative;
  border-radius: 32px;
  padding: 60px;
  overflow: hidden;
  background: linear-gradient(
    135deg,
    #667eea 0%,
    #764ba2 100%
  );
  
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

.tour-content {
  position: relative;
  z-index: 2;
}

.tour-header {
  margin-bottom: 24px;
}

.tour-badge {
  display: inline-block;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10px);
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
  color: white;
  margin-bottom: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.tour-title {
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 700;
  color: white;
  line-height: 1.2;
  margin-bottom: 0;
}

.tour-description {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.9);
  line-height: 1.6;
  margin-bottom: 32px;
  max-width: 600px;
}

.tour-features {
  display: flex;
  gap: 24px;
  margin-bottom: 40px;
  flex-wrap: wrap;
  
  @media (max-width: 768px) {
    justify-content: center;
  }
}

.tour-feature {
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-size: 16px;
  font-weight: 500;
}

.tour-feature-icon {
  color: rgba(255, 255, 255, 0.8);
}

.tour-btn {
  border-radius: 16px !important;
  text-transform: none !important;
  font-weight: 600 !important;
  padding: 0 32px !important;
  height: 56px !important;
  font-size: 16px !important;
  
  .telegram-icon {
    width: 20px;
    height: 20px;
  }
}

.telegram-btn {
  background: white !important;
  color: #667eea !important;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2) !important;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25) !important;
  }
}

.tour-visual {
  position: relative;
  height: 200px;
  
  @media (max-width: 1024px) {
    display: none;
  }
}

.tour-image-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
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
  0%, 100% {
    transform: translateY(0px) rotate(0deg);
  }
  50% {
    transform: translateY(-20px) rotate(180deg);
  }
}

@keyframes pulse {
  0%, 100% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(1);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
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