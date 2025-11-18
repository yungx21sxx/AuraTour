<!-- /Users/sergeymolchanov/WebstormProjects/AuraTour/app/modules/Booking/components/BookingDatePicker.vue -->
<script setup lang="ts">
const DatePicker = defineAsyncComponent(() => import('v-calendar').then(m => m.DatePicker))
const range = defineModel<{ start: Date | null; end: Date | null }>('range', { default: { start: null, end: null } })
const { isMobileOrTablet } = useDevice()
import useAppTheme from '~/modules/Common/useAppTheme'
const { theme } = useAppTheme()
</script>

<template>
  <Suspense>
    <template #default>
      <DatePicker
        v-model.range="range"
        transparent
        :is-dark="theme === 'dark'"
        :min-date="new Date()"
        expanded
        :rows="isMobileOrTablet ? 12 : 1"
        :columns="isMobileOrTablet ? 1 : 2"
      />
    </template>
    <template #fallback>
      <div class="min-h-[270px]" />
    </template>
  </Suspense>
</template>