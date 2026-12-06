<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface IPeopleCount {
  adults: number
  children: number
  childrenAges: (number | null)[]
}

const { useExternalOnMobile = false } = defineProps<{
  useExternalOnMobile?: boolean
}>()

const emit = defineEmits<{
  (event: 'open-external'): void
}>()

const peapleCount = defineModel<IPeopleCount>('peaple-count', {
  default: () => ({
    adults: 2,
    children: 0,
    childrenAges: []
  })
})

// Локальная копия данных для работы внутри компонента
const localPeopleCount = ref<IPeopleCount>({
  adults: peapleCount.value.adults,
  children: peapleCount.value.children,
  childrenAges: [...peapleCount.value.childrenAges]
})

const menuIsOpen = ref(false)
const { isMobileOrTablet } = useDevice()
const describedGroup = computed<string>(() => {
  // Используем основную модель для отображения в UI
  const { adults, childrenAges } = peapleCount.value
  function pluralize(n: number, forms: [string, string, string]): string {
    if (n % 10 === 1 && n % 100 !== 11) {
      return forms[0]
    } else if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) {
      return forms[1]
    } else {
      return forms[2]
    }
  }

  const adultsStr = `${adults} ${pluralize(adults, ['взрослый', 'взрослых', 'взрослых'])}`
  const childrenStr
    = childrenAges.length > 0
      ? `, ${childrenAges.length} ${pluralize(childrenAges.length, ['ребенок', 'ребенка', 'детей'])}`
      : ''

  return `${adultsStr}${childrenStr}`
})

// Массив возможных возрастов детей (от 0 до 17 лет)
const ageOptions = Array.from({ length: 18 }, (_, i) => i)

// Флаг валидации для проверки заполнения всех возрастов
const isValid = computed(() => {
  // Если нет детей, то форма валидна
  if (localPeopleCount.value.childrenAges.length === 0)
    return true

  // Проверяем, что все возрасты заполнены (не равны null или undefined)
  return localPeopleCount.value.childrenAges.every(age => age !== null && age !== undefined)
})

// Обработчик добавления взрослого
function addAdult() {
  localPeopleCount.value.adults += 1
}

// Обработчик удаления взрослого
function removeAdult() {
  if (localPeopleCount.value.adults > 1) {
    localPeopleCount.value.adults -= 1
  }
}

// Обработчик добавления ребенка
function addChild() {
  // Добавляем ребенка и устанавливаем начальный возраст 0
  localPeopleCount.value.childrenAges.push(0)
  // Автоматически обновляем количество детей
  localPeopleCount.value.children = localPeopleCount.value.childrenAges.length
}

// Обработчик удаления ребенка
function removeChild(index: number) {
  localPeopleCount.value.childrenAges.splice(index, 1)
  // Автоматически обновляем количество детей
  localPeopleCount.value.children = localPeopleCount.value.childrenAges.length
}

// Обработчик закрытия меню
function closeMenu() {
  if (isValid.value) {
    applyChanges()
    menuIsOpen.value = false
  }
}

function openMenu() {
  if (isMobileOrTablet && useExternalOnMobile) {
    emit('open-external')
    return
  }

  menuIsOpen.value = true
}

// Функция для применения изменений к основной модели
function applyChanges() {
  const filteredChildrenAges = localPeopleCount.value.childrenAges.filter(
    (age): age is number => age !== null && age !== undefined
  )

  const nextValue = {
    adults: localPeopleCount.value.adults,
    children: filteredChildrenAges.length,
    childrenAges: filteredChildrenAges
  }

  const currentValue = peapleCount.value
  const hasChanges
    = currentValue.adults !== nextValue.adults
      || currentValue.children !== nextValue.children
      || currentValue.childrenAges.length !== nextValue.childrenAges.length
      || currentValue.childrenAges.some((age, index) => age !== nextValue.childrenAges[index])

  if (!hasChanges) {
    return
  }

  // Применяем изменения к основной модели
  peapleCount.value = nextValue
}

// Наблюдатель за открытием/закрытием меню
watch(menuIsOpen, (newValue) => {
  if (newValue) {
    // При открытии меню создаем копию текущих данных
    localPeopleCount.value = {
      adults: peapleCount.value.adults,
      children: peapleCount.value.children,
      childrenAges: [...peapleCount.value.childrenAges]
    }
  } else if (isValid.value) {
    applyChanges()
  }
})
</script>

<template>
  <slot
    v-if="isMobileOrTablet && useExternalOnMobile"
    name="activator"
    :activator-props="{ onClick: openMenu }"
    :described-group="describedGroup"
    :is-open="false"
    :open-menu="openMenu"
    :close-menu="closeMenu"
  />
  <UPopover v-else v-model:open="menuIsOpen" :ui="{ content: 'w-[320px] p-0' }">
    <slot
      name="activator"
      :activator-props="{ onClick: openMenu }"
      :described-group="describedGroup"
      :is-open="menuIsOpen"
      :open-menu="openMenu"
      :close-menu="closeMenu"
    />
    <template #content>
      <div class="p-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="m-0 text-sm font-semibold text-secondary-900">
              Взрослые
            </p>
            <p class="m-0 text-xs text-secondary-500">
              от 18 лет
            </p>
          </div>
          <div class="flex items-center gap-2">
            <UButton
              color="neutral"
              variant="outline"
              size="sm"
              square
              class="rounded-full"
              aria-label="Меньше взрослых"
              :disabled="localPeopleCount.adults === 1"
              @click="removeAdult()"
            >
              <UIcon name="i-lucide-minus" class="size-4" />
            </UButton>
            <span class="w-5 text-center text-sm font-semibold text-secondary-900">
              {{ localPeopleCount.adults }}
            </span>
            <UButton
              color="neutral"
              variant="outline"
              size="sm"
              square
              class="rounded-full"
              aria-label="Больше взрослых"
              @click="addAdult()"
            >
              <UIcon name="i-lucide-plus" class="size-4" />
            </UButton>
          </div>
        </div>

        <div class="mt-4 border-t border-neutral-200 pt-4">
          <p class="m-0 text-sm font-semibold text-secondary-900">
            Дети
          </p>
          <p class="m-0 text-xs text-secondary-500">
            от 0 до 17 лет
          </p>

          <div v-if="localPeopleCount.childrenAges.length" class="mt-3 flex flex-col gap-2">
            <div
              v-for="(_, index) in localPeopleCount.childrenAges"
              :key="index"
              class="flex items-center gap-2"
            >
              <USelect
                :model-value="localPeopleCount.childrenAges[index] ?? undefined"
                :items="ageOptions"
                placeholder="Возраст"
                class="min-w-0 flex-1"
                @update:model-value="
                  localPeopleCount.childrenAges[index] = $event == null ? null : Number($event)
                "
              />
              <UButton
                color="neutral"
                variant="outline"
                size="sm"
                square
                class="rounded-full"
                aria-label="Убрать ребенка"
                @click="removeChild(index)"
              >
                <UIcon name="i-lucide-minus" class="size-4" />
              </UButton>
            </div>
          </div>

          <UButton
            color="neutral"
            variant="outline"
            block
            class="mt-3 rounded-full"
            @click="addChild()"
          >
            <template #leading>
              <UIcon name="i-lucide-plus" class="size-4" />
            </template>
            Добавить ребенка
          </UButton>

          <p v-if="!isValid" class="m-0 mt-2 text-center text-sm text-error-700">
            Укажите возраст для всех детей
          </p>
        </div>

        <UButton block class="mt-4 rounded-full" :disabled="!isValid" @click="closeMenu()">
          Готово
        </UButton>
      </div>
    </template>
  </UPopover>
</template>
