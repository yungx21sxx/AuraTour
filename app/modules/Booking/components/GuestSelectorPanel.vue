<!-- /Users/sergeymolchanov/WebstormProjects/AuraTour/app/modules/Common/Booking/GuestSelectorPanel.vue -->
<script setup lang="ts">
  import { mdiMinus, mdiPlus } from '@mdi/js';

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
        <span class="block text-sm text-md3-onSurfaceVariant">от 18 лет</span>
      </div>
      <div class="flex gap-2 items-center">
        <v-btn
          :icon="mdiMinus"
          density="comfortable"
          variant="tonal"
          :disabled="localPeopleCount.adults === 1"
          @click="removeAdult()"
        />
        <strong>{{ localPeopleCount.adults }}</strong>
        <v-btn :icon="mdiPlus" density="comfortable" variant="tonal" @click="addAdult()" />
      </div>
    </div>

    <div class="mb-4">
      <div class="mb-2">
        <strong>Дети</strong>
        <span class="block text-sm text-md3-onSurfaceVariant">от 0 до 17 лет</span>
      </div>

      <div v-if="localPeopleCount.childrenAges.length > 0" class="flex flex-col gap-3 mb-3">
        <div
          v-for="(age, index) in localPeopleCount.childrenAges"
          :key="index"
          class="flex items-center gap-2"
        >
          <v-select
            v-model="localPeopleCount.childrenAges[index]"
            :items="ageOptions"
            label="Возраст"
            variant="outlined"
            :hide-details="true"
            density="compact"
            class="flex-1"
            :error="localPeopleCount.childrenAges[index] === null"
            :error-messages="localPeopleCount.childrenAges[index] === null ? 'Укажите возраст' : ''"
          />
          <v-btn
            :icon="mdiMinus"
            density="comfortable"
            variant="tonal"
            size="small"
            @click="removeChild(index)"
          />
        </div>
      </div>

      <v-btn prepend-icon="mdiPlus" variant="outlined" class="mt-2" block @click="addChild()"
        >Добавить ребенка</v-btn
      >

      <div v-if="!isValid" class="mt-2 text-center text-md3-error">
        Пожалуйста, укажите возраст для всех детей
      </div>
    </div>
  </div>
</template>
