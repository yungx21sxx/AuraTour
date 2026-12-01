<!-- /Users/sergeymolchanov/WebstormProjects/AuraTour/app/modules/Common/Booking/GuestSelectorPanel.vue -->
<script setup lang="ts">
    
  interface IPeopleCount {
    adults: number;
    children: number;
    childrenAges: (number | null)[];
  }
  const peapleCount = defineModel<IPeopleCount>('peaple-count', {
    default: () => ({ adults: 2, children: 0, childrenAges: [] }),
  });

  const localPeopleCount = ref<IPeopleCount>({
    adults: peapleCount.value.adults,
    children: peapleCount.value.children,
    childrenAges: [...peapleCount.value.childrenAges],
  });
  const ageOptions = Array.from({ length: 18 }, (_, i) => i);
  const isValid = computed(
    () =>
      localPeopleCount.value.childrenAges.length === 0 ||
      localPeopleCount.value.childrenAges.every((a) => a !== null && a !== undefined),
  );

  watch(
    localPeopleCount,
    (val) => {
      const filteredChildrenAges = val.childrenAges.filter((a) => a !== 0);
      peapleCount.value = {
        adults: val.adults,
        children: filteredChildrenAges.length,
        childrenAges: filteredChildrenAges,
      };
    },
    { deep: true },
  );

  function addAdult() {
    localPeopleCount.value.adults += 1;
  }
  function removeAdult() {
    if (localPeopleCount.value.adults > 1) localPeopleCount.value.adults -= 1;
  }
  function addChild() {
    localPeopleCount.value.childrenAges.push(0);
    localPeopleCount.value.children = localPeopleCount.value.childrenAges.length;
  }
  function removeChild(index: number) {
    localPeopleCount.value.childrenAges.splice(index, 1);
    localPeopleCount.value.children = localPeopleCount.value.childrenAges.length;
  }
</script>

<template>
  <div>
    <div class="flex justify-between items-center mb-4">
      <div>
        <strong>Взрослые</strong>
        <span class="block text-sm text-secondary-500">от 18 лет</span>
      </div>
      <div class="flex gap-2 items-center">
        <UButton
          color="neutral"
          variant="soft"
          :disabled="localPeopleCount.adults === 1"
          @click="removeAdult()"
        >
          <UIcon name="i-lucide-minus" class="size-[18px]" />
        </UButton>
        <strong>{{ localPeopleCount.adults }}</strong>
        <UButton color="neutral" variant="soft" @click="addAdult()">
          <UIcon name="i-lucide-plus" class="size-[18px]" />
        </UButton>
      </div>
    </div>

    <div class="mb-4">
      <div class="mb-2">
        <strong>Дети</strong>
        <span class="block text-sm text-secondary-500">от 0 до 17 лет</span>
      </div>

      <div v-if="localPeopleCount.childrenAges.length > 0" class="flex flex-col gap-3 mb-3">
        <div
          v-for="(_, index) in localPeopleCount.childrenAges"
          :key="index"
          class="flex items-center gap-2"
        >
          <USelect
            :model-value="localPeopleCount.childrenAges[index] ?? undefined"
            :items="ageOptions"
            @update:model-value="
              localPeopleCount.childrenAges[index] = $event == null ? null : Number($event)
            "
            placeholder="Возраст"
            class="flex-1"
          />
          <UButton color="neutral" variant="soft" size="sm" @click="removeChild(index)">
            <UIcon name="i-lucide-minus" class="size-4" />
          </UButton>
        </div>
      </div>

      <UButton color="neutral" variant="outline" class="mt-2" block @click="addChild()">
        <UIcon name="i-lucide-plus" class="size-4 mr-1" />
        Добавить ребенка
      </UButton>

      <div v-if="!isValid" class="mt-2 text-center text-error-700">
        Пожалуйста, укажите возраст для всех детей
      </div>
    </div>
  </div>
</template>