<script setup lang="ts">
  withDefaults(
    defineProps<{
      title: string;
      align?: 'center' | 'left' | 'right';
      text?: string | undefined;
      fontSize?: 'md' | 'xl';
    }>(),
    {
      align: 'center',
      text: undefined,
      fontSize: 'md',
    },
  );
</script>

<template>
  <div :class="[`text-${align}`, fontSize === 'xl' ? 'mt-14 mb-10' : 'mt-10 mb-6']">
    <div
      :class="[
        'header-decoration mb-4 h-1 w-[60px] rounded-[2px]',
        align === 'center' ? 'mx-auto' : '',
      ]"
    ></div>
    <h2
      :class="[
        'mb-4 font-bold',
        fontSize === 'xl' ? 'text-[30px] md:text-[38px]' : 'text-[24px] md:text-[32px]',
      ]"
    >
      {{ title }}
    </h2>
    <p v-if="text" class="text-base leading-6 text-md3-onSurfaceVariant md:text-lg md:leading-7">
      {{ text }}
    </p>
  </div>
</template>

<style scoped lang="scss">
  .header-decoration {
    width: 60px;
    height: 4px;
    background: linear-gradient(90deg, var(--md3-primary), var(--md3-secondary));
    border-radius: 2px;
  }
</style>
