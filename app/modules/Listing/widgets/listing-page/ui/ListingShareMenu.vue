<script setup lang="ts">
const props = defineProps<{
  url: string
  title?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const links = computed(() => {
  const page = encodeURIComponent(props.url)
  const title = encodeURIComponent(props.title || props.url)
  const message = encodeURIComponent(`${props.title ? `${props.title} ` : ''}${props.url}`)

  return [
    {
      id: 'vk',
      label: 'ВКонтакте',
      href: `https://vk.com/share.php?url=${page}&title=${title}`,
      color: '#0077FF'
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${page}&text=${title}`,
      color: '#2AABEE'
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${message}`,
      color: '#25D366'
    },
    {
      id: 'ok',
      label: 'Одноклассники',
      href: `https://connect.ok.ru/offer?url=${page}&title=${title}`,
      color: '#F7931E'
    }
  ]
})

async function copyLink() {
  if (!props.url)
    return

  try {
    await navigator.clipboard.writeText(props.url)
    alert('Ссылка скопирована в буфер обмена')
    emit('close')
  } catch (err) {
    console.error('Ошибка при копировании: ', err)
  }
}
</script>

<template>
  <div class="flex w-64 flex-col gap-1 p-1.5">
    <a
      v-for="link in links"
      :key="link.id"
      :href="link.href"
      target="_blank"
      rel="noopener noreferrer"
      class="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-neutral-100"
      @click="emit('close')"
    >
      <span
        class="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
        :style="{ backgroundColor: link.color }"
      >
        <svg v-if="link.id === 'vk'" viewBox="0 0 24 24" class="size-5" aria-hidden="true">
          <path
            fill="currentColor"
            d="M15.07 2H8.93C3.33 2 2 3.33 2 8.93v6.14C2 20.67 3.33 22 8.93 22h6.14C20.67 22 22 20.67 22 15.07V8.93C22 3.33 20.67 2 15.07 2zm3.08 12.27h-1.46c-.55 0-.72-.44-1.71-1.44-.86-.82-1.24-.93-1.45-.93-.3 0-.38.08-.38.5v1.32c0 .36-.11.57-1.05.57-1.55 0-3.27-.94-4.48-2.69-1.82-2.56-2.32-4.48-2.32-4.86 0-.21.08-.4.5-.4h1.46c.37 0 .51.17.65.57.72 2.08 1.92 3.9 2.41 3.9.19 0 .27-.09.27-.56V9.14c-.06-.98-.58-1.06-.58-1.41 0-.17.14-.34.37-.34h2.3c.31 0 .42.17.42.54v2.9c0 .31.14.42.23.42.19 0 .34-.11.69-.46 1.06-1.19 1.82-3.03 1.82-3.03.1-.21.27-.4.64-.4h1.46c.44 0 .53.23.44.54-.18.85-1.95 3.36-1.95 3.36-.16.25-.22.37 0 .65.16.21.67.65 1.01 1.05.63.73 1.12 1.34 1.25 1.76.14.44-.07.66-.5.66z"
          />
        </svg>
        <svg v-else-if="link.id === 'telegram'" viewBox="0 0 24 24" class="size-5" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.5 4.3 2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 11.1-7c.5-.3 1-.1.6.2l-9 8.1-.3 4.6c.5 0 .7-.2 1-.5l2.4-2.3 5 3.7c.9.5 1.6.2 1.8-.9l3.3-15.2c.3-1.3-.5-1.9-1.9-1.4z"
          />
        </svg>
        <svg v-else-if="link.id === 'whatsapp'" viewBox="0 0 24 24" class="size-5" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.32 4.94L2 22l5.39-1.41a10.1 10.1 0 0 0 4.65 1.13h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.89c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.12.11-1.81-.11-.41-.14-.94-.31-1.62-.6-2.85-1.23-4.7-4.1-4.84-4.29-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07 1-2.35.24-.26.64-.38.85-.38h.61c.2 0 .46-.04.72.55.27.62.9 2.15.98 2.3.08.16.13.34.03.54-.1.2-.15.33-.3.51-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.64-.14.26.1 1.64.77 1.92.91.28.14.47.21.54.33.07.12.07.69-.17 1.37z"
          />
        </svg>
        <span v-else class="text-[11px] font-bold leading-none tracking-tight">ok</span>
      </span>
      <span class="text-sm font-medium text-secondary-900">{{ link.label }}</span>
    </a>
    <button
      type="button"
      class="flex items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-neutral-100"
      @click="copyLink"
    >
      <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-secondary-700">
        <UIcon name="i-lucide-link" class="size-4" />
      </span>
      <span class="text-sm font-medium text-secondary-900">Скопировать ссылку</span>
    </button>
  </div>
</template>
