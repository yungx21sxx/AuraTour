<script setup lang="ts">
  import PhoneIcon from '~/modules/Common/icons/PhoneIcon.vue';
  import WhatsIcon from '~/modules/Common/icons/WhatsIcon.vue';
  import TelegaIcon from '~/modules/Common/icons/TelegaIcon.vue';
  import AddressIcon from '~/modules/Common/icons/AddressIcon.vue';
  import MailIcon from '~/modules/Common/icons/MailIcon.vue';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import { ref, onMounted, onUnmounted } from 'vue';
  import { parsePhone } from '~/modules/Common/Utils/phone.utils';
  import useTelegram from '~/composables/UseTelegram';

  const snackbar = ref(false);
  const rule = [(v: string) => !!v || 'Поле обязательно для заполнения'];
  const formRef = ref();
  const isLoading = ref(false);

  // Animation refs
  const contactsRef = ref<HTMLElement | null>(null);
  const formContainerRef = ref<HTMLElement | null>(null);
  const formData = ref({
    name: '',
    phone: '',
    question: '',
  });

  const submit = async () => {
    if (formRef.value) {
      const { valid } = await formRef.value.validate();
      if (!valid) {
        return;
      }
    } else {
      console.error('Form ref is not defined');
      return;
    }
    isLoading.value = true;

    try {
      const { fetchForCallData } = useTelegram();
      // Приведём значения к строкам (исключаем null/undefined) и устраним линтер-ошибку
      await fetchForCallData(
        String(formData.value.phone || ''),
        String(formData.value.name || ''),
        String(formData.value.question || ''),
      );
      snackbar.value = true;
      // Reset form after successful submission
      formData.value = { name: '', phone: '', question: '' };
    } catch (e) {
      alert('Произошла ошибка при отправке!');
    } finally {
      isLoading.value = false;
    }
  };

  onMounted(() => {
    // Intersection Observer for animations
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
    if (contactsRef.value) {
      observer.observe(contactsRef.value);
    }
    if (formContainerRef.value) {
      observer.observe(formContainerRef.value);
    }
    onUnmounted(() => {
      observer.disconnect();
    });
  });
</script>

<template>
  <v-snackbar
    v-model="snackbar"
    color="success"
    timeout="4000"
    location="top"
    class="success-snackbar"
  >
    <div class="flex items-center gap-3">
      <v-icon>mdi-check-circle</v-icon>
      <span class="font-medium">Заявка успешно отправлена!</span>
    </div>

    <template #actions>
      <v-btn color="white" variant="text" class="text-white" @click="snackbar = false">
        Закрыть
      </v-btn>
    </template>
  </v-snackbar>

  <div class="callback-wrapper">
    <!-- Decorative Background Elements -->
    <div class="floating-shapes">
      <div class="shape shape-1"></div>
      <div class="shape shape-2"></div>
      <div class="shape shape-3"></div>
    </div>

    <div class="grid-container">
      <div ref="contactsRef" class="contacts-section">
        <div class="section-header">
          <div class="header-decoration"></div>
          <h2 class="section-title">Служба бронирования</h2>
          <p class="section-subtitle">
            Расскажем о всех доступных предложениях и подберем самое лучшее для вашего идеального
            отдыха
          </p>
        </div>

        <!-- Заменяем v-chip на собственные компактные “pill” кнопки и увеличиваем иконки -->
        <div class="contacts-list">
          <div class="contact-card phone-card">
            <div class="contact-icon-wrapper">
              <PhoneIcon class="contact-icon" />
            </div>
            <div class="contact-content">
              <div class="contact-label">Телефон</div>
              <NuxtLink external target="_blank" href="tel://+79409976702" class="contact-link">
                +7 (940) 997-67-02
              </NuxtLink>

              <!-- Новые элементы вместо v-chip -->
              <div class="contact-actions">
                <a
                  target="_blank"
                  rel="noopener"
                  href="https://wa.me/79409976702"
                  class="contact-pill whatsapp"
                >
                  <WhatsIcon class="pill-icon" />
                  <span>WhatsApp</span>
                </a>

                <a
                  target="_blank"
                  rel="noopener"
                  href="https://t.me/Laura555auratur"
                  class="contact-pill telegram"
                >
                  <TelegaIcon class="pill-icon" />
                  <span>Telegram</span>
                </a>
              </div>
            </div>
          </div>

          <!-- Остальные карточки контактов без v-chip, но с увеличенными иконками и более компактными отступами -->
          <div class="contact-card address-card">
            <div class="contact-icon-wrapper">
              <AddressIcon class="contact-icon" />
            </div>
            <div class="contact-content">
              <div class="contact-label">Адрес</div>
              <div class="contact-value">г. Гудаута, Очамчирская 89</div>
            </div>
          </div>

          <div class="contact-card email-card">
            <div class="contact-icon-wrapper">
              <MailIcon class="contact-icon" />
            </div>
            <div class="contact-content">
              <div class="contact-label">Почта</div>
              <NuxtLink
                to="mailto:lana.2015lana@mail.ru"
                external
                target="_blank"
                class="contact-link"
              >
                lana.2015lana@mail.ru
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <div ref="formContainerRef" class="form-section">
        <div class="form-container">
          <div class="form-header">
            <h3 class="form-title">Оставить заявку</h3>
            <p class="form-subtitle">Мы свяжемся с вами в течение 15 минут</p>
          </div>

          <v-form ref="formRef" class="booking-form" @submit.prevent="submit">
            <div class="form-fields">
              <v-text-field
                v-model="formData.name"
                :rules="rule"
                variant="outlined"
                label="Ваше имя"
                class="custom-field"
                prepend-inner-icon="mdi-account-outline"
              />
              <v-text-field
                v-model="formData.phone"
                label="Номер телефона"
                :rules="rule"
                variant="outlined"
                class="custom-field"
                prepend-inner-icon="mdi-phone-outline"
              />
              <v-textarea
                v-model="formData.question"
                label="Пожелания (необязательно)"
                variant="outlined"
                class="custom-field"
                prepend-inner-icon="mdi-message-text-outline"
                rows="3"
                auto-grow
              />
            </div>

            <BtnPrimary :loading="isLoading" type="submit" block class="submit-button">
              <v-icon left class="mr-2">mdi-send</v-icon>
              Отправить заявку
            </BtnPrimary>
          </v-form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(40px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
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

  @keyframes pulse {
    0%,
    100% {
      transform: scale(1);
      opacity: 0.7;
    }
    50% {
      transform: scale(1.1);
      opacity: 1;
    }
  }

  .animate-fade-in-up {
    animation: fadeInUp 0.8s ease-out forwards;
  }

  .callback-wrapper {
    position: relative;
    padding: 3rem 0;
    overflow: hidden;
    @apply bg-gradient-to-br from-md3-surface via-md3-surfaceContainer to-md3-surfaceContainerHigh;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: radial-gradient(
        ellipse at top,
        rgba(var(--md3-primary), 0.1) 0%,
        transparent 70%
      );
      pointer-events: none;
    }
  }

  .floating-shapes {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 1;
  }

  .contact-actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.75rem; /* было 1rem */
    flex-wrap: wrap;
  }

  .contact-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    border-radius: 9999px;
    padding: 8px 12px; /* компактнее чипа */
    font-weight: 600;
    font-size: 0.9rem;
    text-decoration: none;
    border: 1px solid transparent;
    transition: all 0.2s ease;
    will-change: transform, box-shadow, background-color, color;
  }

  .pill-icon {
    width: 18px; /* свои иконки крупнее, чем в v-chip */
    height: 18px;
  }

  /* WhatsApp стиль */
  .contact-pill.whatsapp {
    color: #166534;
    background: rgba(22, 101, 52, 0.08);
    border-color: rgba(22, 101, 52, 0.2);
  }
  .contact-pill.whatsapp:hover {
    transform: translateY(-1px);
    background: rgba(22, 101, 52, 0.14);
    box-shadow: 0 4px 10px rgba(22, 101, 52, 0.25);
  }

  /* Telegram стиль */
  .contact-pill.telegram {
    color: #0c4a6e;
    background: rgba(12, 74, 110, 0.08);
    border-color: rgba(12, 74, 110, 0.2);
  }
  .contact-pill.telegram:hover {
    transform: translateY(-1px);
    background: rgba(12, 74, 110, 0.14);
    box-shadow: 0 4px 10px rgba(12, 74, 110, 0.25);
  }

  html.dark {
    .contact-pill.whatsapp {
      color: white;
      background: rgba(39, 219, 108, 0.195);
      border-color: rgba(45, 213, 109, 0.2);
    }
    .contact-pill.whatsapp:hover {
      transform: translateY(-1px);
      background: rgba(22, 101, 52, 0.14);
      box-shadow: 0 4px 10px rgba(22, 101, 52, 0.25);
    }
    .contact-pill.telegram {
      color: white;
      background: rgba(15, 142, 216, 0.43);
      border-color: rgba(12, 74, 110, 0.2);
    }
    .contact-pill.telegram:hover {
      transform: translateY(-1px);
      background: rgba(21, 132, 196, 0.14);
      box-shadow: 0 4px 10px rgba(12, 74, 110, 0.25);
    }
  }

  .shape {
    position: absolute;
    border-radius: 50%;
    background: linear-gradient(
      135deg,
      rgba(var(--md3-primary), 0.3),
      rgba(var(--md3-secondary), 0.2)
    );
    animation: float 6s ease-in-out infinite;

    &.shape-1 {
      width: 100px;
      height: 100px;
      top: 10%;
      left: 10%;
      animation-delay: 0s;
    }

    &.shape-2 {
      width: 60px;
      height: 60px;
      top: 60%;
      right: 15%;
      animation-delay: 2s;
    }

    &.shape-3 {
      width: 80px;
      height: 80px;
      bottom: 20%;
      left: 20%;
      animation-delay: 4s;
    }
  }

  .grid-container {
    position: relative;
    z-index: 2;
    max-width: 1250px;
    margin: 0 auto;
    padding: 0 2rem;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4rem;
    align-items: start;

    @media screen and (max-width: 968px) {
      grid-template-columns: 1fr;
      gap: 3rem;
    }

    @media screen and (max-width: 600px) {
      padding: 0 1rem;
      gap: 2rem;
    }
  }

  .contacts-section {
    opacity: 0;
    transform: translateY(40px);
  }

  .section-header {
    margin-bottom: 3rem;
    position: relative;
  }

  .header-decoration {
    width: 60px;
    height: 4px;
    @apply bg-gradient-to-r from-md3-primary to-md3-secondary;
    border-radius: 2px;
    margin-bottom: 1.5rem;
  }

  .section-title {
    font-size: clamp(28px, 5vw, 38px);
    font-weight: 700;
    line-height: 1.2;
    margin-bottom: 1rem;
    @apply text-md3-onSurface;
    background: linear-gradient(135deg, rgb(var(--md3-primary)), rgb(var(--md3-secondary)));
    background-clip: text;

    @media screen and (max-width: 600px) {
      font-size: 2rem;
    }
  }

  .section-subtitle {
    font-size: 1.125rem;
    line-height: 1.6;
    @apply text-md3-onSurfaceVariant;
    max-width: 90%;
  }

  .contacts-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .contact-card {
    display: flex;
    gap: 1.5rem;
    padding: 1rem;
    border-radius: 24px;
    @apply bg-md3-surface;
    border: 1px solid rgba(var(--md3-outline), 0.2);
    box-shadow:
      0 2px 8px rgba(0, 0, 0, 0.06),
      0 8px 24px rgba(0, 0, 0, 0.04);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
    overflow: hidden;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 4px;
      background: linear-gradient(90deg, rgb(var(--md3-primary)), rgb(var(--md3-secondary)));
      transform: scaleX(0);
      transition: transform 0.3s ease;
    }
    @media (hover: hover) {
      &:hover {
        transform: translateY(-4px);
        box-shadow:
          0 8px 16px rgba(0, 0, 0, 0.1),
          0 16px 32px rgba(0, 0, 0, 0.08);

        &::before {
          transform: scaleX(1);
        }

        .contact-icon {
          transform: scale(1.1);
          filter: drop-shadow(0 4px 8px rgba(var(--md3-primary), 0.3));
        }
      }
    }
  }

  html.dark .contact-card {
    @apply bg-md3-surfaceContainerHighest;
  }

  .contact-icon-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 20px;
    background: linear-gradient(
      135deg,
      rgba(var(--md3-primary), 0.15),
      rgba(var(--md3-secondary), 0.1)
    );
    backdrop-filter: blur(10px);
    flex-shrink: 0;
  }

  .contact-icon {
    width: 38px;
    height: 38px;
    transition: all 0.3s ease;
    @apply text-md3-primary;
  }

  .contact-content {
    flex: 1;
    min-width: 0;
  }

  .contact-label {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    @apply text-md3-primary;
    margin-bottom: 0.5rem;
  }

  .contact-link {
    font-size: 1.25rem;
    font-weight: 500;
    @apply text-md3-onSurface;
    text-decoration: none;
    transition: all 0.3s ease;

    &:hover {
      @apply text-md3-primary;
      text-decoration: underline;
    }
  }

  .contact-value {
    font-size: 1.125rem;
    font-weight: 500;
    @apply text-md3-onSurface;
    line-height: 1.4;
  }

  .contact-chips {
    display: flex;
    gap: 0.75rem;
    margin-top: 1rem;
    flex-wrap: wrap;
  }

  .whatsapp-chip {
    @apply bg-green-50 text-green-700;
    border: 1px solid rgba(34, 197, 94, 0.2);

    &:hover {
      @apply bg-green-100;
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(34, 197, 94, 0.3);
    }
  }

  .telegram-chip {
    @apply bg-blue-50 text-blue-700;
    border: 1px solid rgba(59, 130, 246, 0.2);

    &:hover {
      @apply bg-blue-100;
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(59, 130, 246, 0.3);
    }
  }

  .chip-icon {
    width: 16px;
    height: 16px;
  }

  .form-section {
    opacity: 0;
    transform: translateY(40px);
  }

  .form-container {
    top: 2rem;
    padding: 2rem;
    border-radius: 32px;
    @apply bg-md3-surface;
    border: 1px solid rgba(var(--md3-outline), 0.15);
    box-shadow:
      0 4px 16px rgba(0, 0, 0, 0.08),
      0 16px 48px rgba(0, 0, 0, 0.06);
    backdrop-filter: blur(20px);
    position: relative;
    overflow: hidden;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 100%;
      background: linear-gradient(
        135deg,
        rgba(var(--md3-primary), 0.05) 0%,
        rgba(var(--md3-secondary), 0.03) 100%
      );
      pointer-events: none;
    }

    @media screen and (max-width: 600px) {
      padding: 2rem 1.5rem;
      border-radius: 24px;
    }
  }

  .form-header {
    text-align: center;
    margin-bottom: 2.5rem;
    position: relative;
    z-index: 1;
  }

  .form-title {
    font-size: 2rem;
    font-weight: 700;
    @apply text-md3-onSurface;
    margin-bottom: 0.5rem;
  }

  .form-subtitle {
    @apply text-md3-onSurfaceVariant;
    font-size: 0.95rem;
  }

  .booking-form {
    position: relative;
    z-index: 1;
  }

  .form-fields {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 2rem;
  }

  .custom-field {
    :deep(.v-field) {
      border-radius: 16px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      transition: all 0.3s ease;

      &:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      }

      &.v-field--focused {
        box-shadow: 0 4px 16px rgba(var(--md3-primary), 0.2);
      }
    }

    :deep(.v-field__prepend-inner) {
      @apply text-md3-onSurfaceVariant;
      transition: color 0.3s ease;
    }

    &:focus-within :deep(.v-field__prepend-inner) {
      @apply text-md3-primary;
    }
  }

  .submit-button {
    margin-top: 1rem;
    height: 56px;
    border-radius: 16px;
    font-weight: 600;
    text-transform: none;
    letter-spacing: 0.5px;
    box-shadow:
      0 4px 12px rgba(var(--md3-primary), 0.3),
      0 8px 24px rgba(var(--md3-primary), 0.15);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);

    &:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow:
        0 8px 16px rgba(var(--md3-primary), 0.4),
        0 16px 32px rgba(var(--md3-primary), 0.2);
    }
  }

  .success-snackbar {
    :deep(.v-snackbar__wrapper) {
      border-radius: 16px;
      backdrop-filter: blur(20px);
    }
  }

  @media screen and (max-width: 600px) {
    .callback-wrapper {
      padding: 2rem 0;
    }

    .contact-card {
      padding: 0.8rem;
      border-radius: 20px;
      gap: 0.7rem;
    }

    .contact-icon-wrapper {
      width: 56px;
      height: 56px;
      border-radius: 16px;
    }

    .contact-icon {
      width: 32px;
      height: 32px;
    }
  }
</style>
