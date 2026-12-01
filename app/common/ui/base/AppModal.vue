<script setup lang="ts">
  const open = defineModel<boolean>('open', { default: false });

  const props = withDefaults(
    defineProps<{
      title?: string;
      description?: string;
      /** auto — шторка на телефоне, окно на десктопе */
      mode?: 'auto' | 'modal' | 'drawer';
      modalClass?: string;
      direction?: 'top' | 'right' | 'bottom' | 'left';
      handle?: boolean;
      dismissible?: boolean;
      fullscreen?: boolean;
      /** Свой каркас: шапка и отступы AppModal не рисуются */
      bare?: boolean;
    }>(),
    {
      mode: 'auto',
      modalClass: 'max-w-[440px]',
      direction: 'bottom',
      handle: true,
      dismissible: true,
      fullscreen: false,
      bare: false,
    },
  );

  const { isMobile } = useDevice();

  const isDrawer = computed(() => {
    if (props.mode === 'drawer') return true;
    if (props.mode === 'modal') return false;
    return unref(isMobile);
  });

  function close() {
    open.value = false;
  }
</script>

<template>
  <UDrawer
    v-if="isDrawer"
    v-model:open="open"
    :title="title"
    :description="description"
    :direction="direction"
    :handle="handle"
    :dismissible="dismissible"
    :ui="{
      overlay: fullscreen ? 'z-[80]' : undefined,
      content: fullscreen
        ? 'z-[80] h-dvh max-h-dvh rounded-none bg-white'
        : 'mt-0 h-[90dvh] max-h-[90dvh] rounded-t-2xl bg-white',
    }"
  >
    <template #content>
      <slot v-if="bare" />
      <div v-else
        class="flex h-full min-h-0 flex-col gap-4 overflow-hidden bg-white px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <slot name="header" :close="close">
          <div class="flex shrink-0 items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 v-if="title" class="m-0 text-xl font-semibold text-primary-700">{{ title }}</h2>
              <p v-if="description" class="m-0 mt-1 text-sm leading-snug text-secondary-500">
                {{ description }}
              </p>
            </div>
            <UButton color="neutral" variant="ghost" square aria-label="Закрыть" @click="close">
              <UIcon name="i-lucide-x" class="size-5" />
            </UButton>
          </div>
        </slot>
        <div class="min-h-0 flex-1 overflow-y-auto px-1">
          <slot />
        </div>
        <div v-if="$slots.footer" class="shrink-0">
          <slot name="footer" />
        </div>
      </div>
    </template>
  </UDrawer>

  <UModal
    v-else
    v-model:open="open"
    :title="title"
    :description="description"
    :dismissible="dismissible"
    :fullscreen="fullscreen"
    :ui="{
      overlay: fullscreen ? 'z-[80]' : undefined,
      content: fullscreen ? 'z-[80] h-dvh max-h-none max-w-none p-0' : `p-0 ${modalClass}`,
    }"
  >
    <template #content>
      <slot v-if="bare" />
      <UCard v-else
        :ui="{
          root: 'border-0 bg-white shadow-none ring-0',
          body: 'flex flex-col gap-4 p-5 sm:p-6',
        }"
      >
        <slot name="header" :close="close">
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 v-if="title" class="m-0 text-xl font-semibold text-primary-700">{{ title }}</h2>
              <p v-if="description" class="m-0 mt-1 text-sm leading-snug text-secondary-500">
                {{ description }}
              </p>
            </div>
            <UButton color="neutral" variant="ghost" square aria-label="Закрыть" @click="close">
              <UIcon name="i-lucide-x" class="size-5" />
            </UButton>
          </div>
        </slot>
        <slot />
        <div v-if="$slots.footer">
          <slot name="footer" />
        </div>
      </UCard>
    </template>
  </UModal>
</template>
