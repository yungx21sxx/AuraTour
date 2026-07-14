<script setup lang="ts">
  import { mdiAccountOutline, mdiMinus, mdiPlus } from '@mdi/js';
  import { computed, ref, watch } from 'vue';

  interface IPeopleCount {
    adults: number;
    children: number;
    childrenAges: (number | null)[];
  }

  const peapleCount = defineModel<IPeopleCount>('peaple-count', {
    default: {
      adults: 2,
      children: 0,
      childrenAges: [],
    },
  });

  // Локальная копия данных для работы внутри компонента
  const localPeopleCount = ref<IPeopleCount>({
    adults: peapleCount.value.adults,
    children: peapleCount.value.children,
    childrenAges: [...peapleCount.value.childrenAges],
  });

  const { variant = 'card', useExternalOnMobile = false } = defineProps<{
    variant?: 'card' | 'chip' | 'listing' | 'card-dark';
    chipLight?: boolean;
    useExternalOnMobile?: boolean;
  }>();

  const menuIsOpen = ref(false);
  const { isMobileOrTablet } = useDevice();
  const emit = defineEmits(['open-external']);

  const describedGroup = computed<string>(() => {
    // Используем основную модель для отображения в UI
    const { adults, childrenAges } = peapleCount.value;
    function pluralize(n: number, forms: [string, string, string]): string {
      if (n % 10 === 1 && n % 100 !== 11) {
        return forms[0];
      } else if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) {
        return forms[1];
      } else {
        return forms[2];
      }
    }

    const adultsStr = `${adults} ${pluralize(adults, ['взрослый', 'взрослых', 'взрослых'])}`;
    const childrenStr =
      childrenAges.length > 0
        ? `, ${childrenAges.length} ${pluralize(childrenAges.length, ['ребенок', 'ребенка', 'детей'])}`
        : '';

    return `${adultsStr}${childrenStr}`;
  });

  // Массив возможных возрастов детей (от 0 до 17 лет)
  const ageOptions = Array.from({ length: 18 }, (_, i) => i);

  // Флаг валидации для проверки заполнения всех возрастов
  const isValid = computed(() => {
    // Если нет детей, то форма валидна
    if (localPeopleCount.value.childrenAges.length === 0) return true;

    // Проверяем, что все возрасты заполнены (не равны null или undefined)
    return localPeopleCount.value.childrenAges.every((age) => age !== null && age !== undefined);
  });

  // Обработчик добавления взрослого
  function addAdult() {
    localPeopleCount.value.adults += 1;
  }

  // Обработчик удаления взрослого
  function removeAdult() {
    if (localPeopleCount.value.adults > 1) {
      localPeopleCount.value.adults -= 1;
    }
  }

  // Обработчик добавления ребенка
  function addChild() {
    // Добавляем ребенка и устанавливаем начальный возраст 0
    localPeopleCount.value.childrenAges.push(0);
    // Автоматически обновляем количество детей
    localPeopleCount.value.children = localPeopleCount.value.childrenAges.length;
  }

  // Обработчик удаления ребенка
  function removeChild(index: number) {
    localPeopleCount.value.childrenAges.splice(index, 1);
    // Автоматически обновляем количество детей
    localPeopleCount.value.children = localPeopleCount.value.childrenAges.length;
  }

  // Обработчик закрытия меню
  function closeMenu() {
    if (isValid.value) {
      applyChanges();
      menuIsOpen.value = false;
    }
  }

  // Функция для применения изменений к основной модели
  function applyChanges() {
    // Удаляем детей с возрастом 0
    const filteredChildrenAges = localPeopleCount.value.childrenAges.filter((age) => age !== 0);

    const nextValue = {
      adults: localPeopleCount.value.adults,
      children: filteredChildrenAges.length,
      childrenAges: filteredChildrenAges,
    };

    const currentValue = peapleCount.value;
    const hasChanges =
      currentValue.adults !== nextValue.adults ||
      currentValue.children !== nextValue.children ||
      currentValue.childrenAges.length !== nextValue.childrenAges.length ||
      currentValue.childrenAges.some((age, index) => age !== nextValue.childrenAges[index]);

    if (!hasChanges) {
      return;
    }

    // Применяем изменения к основной модели
    peapleCount.value = nextValue;
  }

  // Наблюдатель за открытием/закрытием меню
  watch(menuIsOpen, (newValue) => {
    if (newValue) {
      // При открытии меню создаем копию текущих данных
      localPeopleCount.value = {
        adults: peapleCount.value.adults,
        children: peapleCount.value.children,
        childrenAges: [...peapleCount.value.childrenAges],
      };
    } else {
      // При закрытии меню применяем изменения
      applyChanges();
    }
  });
</script>

<template>
  <v-menu v-model="menuIsOpen" :close-on-content-click="false">
    <template #activator="{ props }">
      <v-card
        v-if="variant === 'card' || variant === 'card-dark'"
        color="rgba(0,0,0,0)"
        :theme="variant === 'card-dark' ? 'dark' : undefined"
        class="input-people"
        v-bind="isMobileOrTablet && useExternalOnMobile ? {} : props"
        :ripple="{ class: 'ripple-color' }"
        @click="isMobileOrTablet && useExternalOnMobile ? emit('open-external') : null"
      >
        <v-icon :icon="mdiAccountOutline" />
        <span>{{ describedGroup }}</span>
      </v-card>
      <v-btn
        v-else-if="variant === 'chip'"
        aria-label="Выберите количесвто гостей"
        variant="tonal"
        class="max-[420px]:w-full"
        size="large"
        :prepend-icon="mdiAccountOutline"
        v-bind="isMobileOrTablet && useExternalOnMobile ? {} : props"
        @click="isMobileOrTablet && useExternalOnMobile ? emit('open-external') : null"
      >
        {{ describedGroup }}
      </v-btn>
      <v-card
        v-else
        color="surfaceVariant"
        v-bind="isMobileOrTablet && useExternalOnMobile ? {} : props"
        class="booking-input"
        :ripple="{ class: 'ripple-color' }"
        @click="isMobileOrTablet && useExternalOnMobile ? emit('open-external') : null"
      >
        <span class="label">Кол-во гостей</span>
        <div class="booking-input-body">
          <v-icon :icon="mdiAccountOutline"></v-icon>
          <span>{{ describedGroup }}</span>
        </div>
      </v-card>
    </template>
    <v-card min-width="300" elevation="2">
      <v-card-item>
        <div class="amount">
          <div class="amount__info">
            <strong class="amount__title">Взрослые</strong>
            <span class="amount__subtitle">от 18 лет</span>
          </div>
          <div class="amount__range">
            <v-btn
              :icon="mdiMinus"
              density="comfortable"
              variant="tonal"
              :disabled="localPeopleCount.adults === 1"
              @click="removeAdult()"
            />
            <strong class="amount__output">{{ localPeopleCount.adults }}</strong>
            <v-btn :icon="mdiPlus" density="comfortable" variant="tonal" @click="addAdult()" />
          </div>
        </div>

        <!-- Секция детей -->
        <div class="children-section">
          <div class="amount__info mb-2">
            <strong class="amount__title">Дети</strong>
            <span class="amount__subtitle">от 0 до 17 лет</span>
          </div>

          <!-- Список детей с выбором возраста -->
          <div v-if="localPeopleCount.childrenAges.length > 0" class="children-list">
            <div
              v-for="(_, index) in localPeopleCount.childrenAges"
              :key="index"
              class="child-item"
            >
              <div class="child-age-selector">
                <v-select
                  v-model="localPeopleCount.childrenAges[index]"
                  :items="ageOptions"
                  label="Возраст"
                  variant="outlined"
                  :hide-details="true"
                  density="compact"
                  class="age-select"
                  :error="localPeopleCount.childrenAges[index] === null"
                  :error-messages="
                    localPeopleCount.childrenAges[index] === null ? 'Укажите возраст' : ''
                  "
                ></v-select>
                <v-btn
                  :icon="mdiMinus"
                  density="comfortable"
                  variant="tonal"
                  size="small"
                  @click="removeChild(index)"
                />
              </div>
            </div>
          </div>

          <!-- Кнопка добавления ребенка -->
          <v-btn
            prepend-icon="mdiPlus"
            variant="outlined"
            class="mt-2 mb-4"
            block
            @click="addChild()"
          >
            Добавить ребенка
          </v-btn>

          <!-- Сообщение об ошибке валидации -->
          <div v-if="!isValid" class="validation-error mt-2 mb-2">
            Пожалуйста, укажите возраст для всех детей
          </div>
        </div>

        <v-btn width="100%" :disabled="!isValid" @click="closeMenu()"> Готово </v-btn>
      </v-card-item>
    </v-card>
  </v-menu>
</template>

<style scoped lang="scss">
  .input-people {
    padding-left: 24px;
    width: 100%;
    display: flex;
    gap: 8px;
    align-items: center;
    height: 65px;
    border-radius: 0;
    box-shadow: none;

    &.error span {
      color: #ff7878;
    }

    &:not(&_first)::before {
      background: #d9d9d9;
      bottom: 15px;
      content: '';
      left: -1px;
      position: absolute;
      top: 15px;
      transition: opacity 0.2s ease;
      width: 2px;
    }

    @media screen and (max-width: 750px) {
      &:not(&_first)::before {
        display: none;
      }
    }
  }

  .booking-input {
    width: 100%;
    border-radius: 8px;
    box-shadow: none !important;
    padding: 1px 12px 8px 12px;

    .label {
      font-size: 12px;
    }

    &-body {
      display: flex;
      font-size: 14px;
      gap: 8px;
      //margin-top: 4px;
    }
  }

  .amount {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    &__info {
      & > * {
        display: block;
      }
    }

    &__range {
      display: flex;
      gap: 8px;
      align-items: center;
    }
  }

  .children-section {
    margin-bottom: 16px;
  }

  .children-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 12px;
  }

  .child-item {
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    padding: 12px;
  }

  .child-age-selector {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .child-label {
    min-width: 80px;
  }

  .age-select {
    flex-grow: 1;
  }

  .validation-error {
    color: #ff5252;
    font-size: 14px;
    text-align: center;
  }
</style>
