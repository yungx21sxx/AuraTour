<script setup lang="ts">
import { openedModals } from '~/common/ui/base/opened-modals'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** auto — шторка на телефоне, окно на десктопе */
    mode?: 'auto' | 'modal' | 'drawer'
    modalClass?: string
    sheetClass?: string
    overlayClass?: string
    direction?: 'top' | 'right' | 'bottom' | 'left'
    handle?: boolean
    dismissible?: boolean
    fullscreen?: boolean
    /** Свой каркас: шапка и отступы AppModal не рисуются */
    bare?: boolean
  }>(),
  {
    mode: 'auto',
    modalClass: 'max-w-[440px]',
    sheetClass: '',
    overlayClass: '',
    direction: 'bottom',
    handle: true,
    dismissible: true,
    fullscreen: false,
    bare: false
  }
)

const open = defineModel<boolean>('open', { default: false })

const modalId = Symbol('app-modal')

function close() {
  open.value = false
}

watch(open, (isOpen) => {
  if (!import.meta.client)
    return

  if (!isOpen) {
    openedModals.delete(modalId)
    return
  }

  for (const [id, closeModal] of [...openedModals]) {
    if (id !== modalId)
      closeModal()
  }

  openedModals.set(modalId, close)
}, { immediate: true })

onScopeDispose(() => {
  openedModals.delete(modalId)
})

const { isMobile } = useDevice()

const isDrawer = computed(() => {
  if (props.mode === 'drawer')
    return true
  if (props.mode === 'modal')
    return false
  return unref(isMobile)
})

const drawerContentClass = computed(() => {
  if (props.fullscreen)
    return 'z-[80] h-dvh max-h-dvh rounded-none bg-white'
  if (props.direction === 'bottom') {
    return `mt-0 flex h-[90dvh] max-h-[90dvh] flex-col overflow-hidden rounded-t-2xl bg-white ${props.sheetClass}`
  }
  return props.modalClass
})

const overlayClassName = computed(() =>
  [
    props.fullscreen ? 'z-[80]' : '',
    props.overlayClass
  ].filter(Boolean).join(' ') || undefined
)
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
      overlay: overlayClassName,
      content: drawerContentClass
    }"
  >
    <template #content>
      <slot v-if="bare" />
      <div
        v-else
        class="flex h-full min-h-0 flex-col gap-4 overflow-hidden bg-white px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <slot name="header" :close="close">
          <div class="flex shrink-0 items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 v-if="title" class="m-0 text-xl font-semibold text-primary-700">
                {{ title }}
              </h2>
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
      overlay: overlayClassName,
      content: fullscreen
        ? 'z-[80] flex h-dvh max-h-dvh max-w-none flex-col overflow-hidden p-0'
        : `flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden p-0 ${modalClass}`
    }"
  >
    <template #content>
      <div v-if="bare" class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <slot />
      </div>
      <div v-else class="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
        <slot name="header" :close="close">
          <div class="flex shrink-0 items-center justify-between gap-3 px-5 pt-5 sm:px-6">
            <div class="min-w-0">
              <h2 v-if="title" class="m-0 text-xl font-semibold text-primary-700">
                {{ title }}
              </h2>
              <p v-if="description" class="m-0 mt-1 text-sm leading-snug text-secondary-500">
                {{ description }}
              </p>
            </div>
            <UButton color="neutral" variant="ghost" square aria-label="Закрыть" @click="close">
              <UIcon name="i-lucide-x" class="size-5" />
            </UButton>
          </div>
        </slot>
        <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          <slot />
        </div>
        <div v-if="$slots.footer" class="shrink-0 px-5 pt-2 pb-5 sm:px-6">
          <slot name="footer" />
        </div>
      </div>
    </template>
  </UModal>
</template>
