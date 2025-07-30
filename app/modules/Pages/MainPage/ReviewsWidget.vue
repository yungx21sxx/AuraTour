<template>
   <div>

         <!-- Спиннер с надписью -->
         <div v-show="loading && !error" class="flex justify-center items-center flex-col gap-4 h-[417px] max-[480px]:h-[621px]">
            <v-progress-circular
                indeterminate
                color="inversePrimary"
                class="mb-2"
                :size="70"
                :width="7"
            />
            <div>Загрузка отзывов…</div>
         </div>

         <!-- Виджет-контейнер (всегда в DOM) -->
         <div
             class="sw-app"
             data-app="1c8bed9b2859026f76458772d7114a34"
         ></div>

         <!-- Ошибка -->
         <v-alert
             v-show="error"
             type="error"
             title="Ошибка загрузки отзывов"
             text="К сожалению, не удалось загрузить отзывы. Пожалуйста, попробуйте позже."
         />
   </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'

const loading = ref(false)
const error = ref(false)

let visibilityObserver: IntersectionObserver | null = null
let mutationObserver: MutationObserver | null = null

// Загрузка скрипта
const loadScript = (): Promise<void> => {
   return new Promise((resolve, reject) => {
      if (document.querySelector('script[src="https://res.smartwidgets.ru/app.js"]')) {
         return resolve()
      }

      const script = document.createElement('script')
      script.src = 'https://res.smartwidgets.ru/app.js'
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Script load error'))
      document.body.appendChild(script)
   })
}

onMounted(() => {
   const widgetElement = document.querySelector('.sw-app')
   if (!widgetElement) return

   // Проверяем, не загружен ли уже виджет
   if (widgetElement.children.length > 0) {
      // Виджет уже загружен, не показываем загрузку
      loading.value = false
      return
   }

   visibilityObserver = new IntersectionObserver(async (entries) => {
      const entry = entries[0]
      if (entry && entry.isIntersecting) {
         visibilityObserver?.disconnect()
         
         // Повторная проверка перед началом загрузки
         if (widgetElement.children.length > 0) {
            loading.value = false
            return
         }
         
         loading.value = true

         try {
            await loadScript()

            // Отслеживаем, когда в div.sw-app появится вложенный DOM
            mutationObserver = new MutationObserver(() => {
               if (widgetElement.children.length > 0) {
                  mutationObserver?.disconnect()
                  loading.value = false
               }
            })

            mutationObserver.observe(widgetElement, { childList: true })
            
            // Дополнительная проверка через небольшой таймаут на случай, 
            // если виджет уже был инициализирован, но MutationObserver не сработал
            setTimeout(() => {
               if (widgetElement.children.length > 0) {
                  mutationObserver?.disconnect()
                  loading.value = false
               }
            }, 100)
            
         } catch (e) {
            error.value = true
            loading.value = false
         }
      }
   }, {
      threshold: 0.1,
   })

   visibilityObserver.observe(widgetElement)
})

onBeforeUnmount(() => {
   visibilityObserver?.disconnect()
   mutationObserver?.disconnect()
})
</script>