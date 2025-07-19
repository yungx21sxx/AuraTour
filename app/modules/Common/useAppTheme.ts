import { useTheme as useVuetifyTheme } from 'vuetify'
import { onMounted, watch, onUnmounted, computed } from 'vue'

function setThemeCookie(theme: 'light' | 'dark') {
    document.cookie = `theme=${theme}; path=/; max-age=31536000` // 1 год
}

function getThemeFromCookie(): 'light' | 'dark' | null {
    const match = document.cookie.match(/(?:^|;\s*)theme=(light|dark)/)
    return match?.[1] as 'light' | 'dark' | null
}

export default function useAppTheme() {
    const theme = useState<'light' | 'dark'>('theme', () => 'light')
    const themeDetectedByHeader = useState<boolean>('themeDetectedByHeader', () => false)
    const vuetifyTheme = useVuetifyTheme()

    // Единый реактивный useHead для управления HTML классами
    useHead({
        htmlAttrs: {
            class: computed(() => theme.value)
        }
    })

    const applyTheme = (t: 'light' | 'dark') => {
        // Применяем тему к Vuetify
        vuetifyTheme.change(t);

        // Применяем тему к документу (только на клиенте)
        if (process.client) {
            setThemeCookie(t)
        }
    }

    // SSR: берём тему из контекста и синхронизируем с HTML классом
    if (process.server) {
        const nuxtApp = useNuxtApp()
        const serverTheme = nuxtApp.ssrContext?.event.context.userTheme
        const headerDetected = nuxtApp.ssrContext?.event.context.themeDetectedByHeader

        if (serverTheme === 'light' || serverTheme === 'dark') {
            theme.value = serverTheme
        }

        if (headerDetected) {
            themeDetectedByHeader.value = true
        }

        // Применяем тему к Vuetify сразу на сервере
        vuetifyTheme.change(theme.value);
    }

    if (process.client) {
        // Если тема была определена по заголовку, сохраняем её в куки
        if (themeDetectedByHeader.value) {
            setThemeCookie(theme.value)
        } else {
            // Берём из cookie
            const cookieTheme = getThemeFromCookie()

            if (cookieTheme === 'light' || cookieTheme === 'dark') {
                theme.value = cookieTheme
            } else {
                // Если нет в куках — fallback по предпочтениям пользователя
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
                const detectedTheme = prefersDark ? 'dark' : 'light'

                // Если определенная тема отличается от серверной, обновляем
                if (detectedTheme !== theme.value) {
                    theme.value = detectedTheme
                    // Перезагружаем страницу для правильного SSR только если нужно
                    setTimeout(() => {
                        window.location.reload()
                    }, 50)
                    return
                }
            }
        }

        // Применяем тему сразу при инициализации на клиенте
        applyTheme(theme.value)

        // Отслеживаем изменения системных предпочтений
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        const handleSystemThemeChange = (e: MediaQueryListEvent) => {
            // Обновляем тему только если пользователь не установил свою предпочтительную тему
            const savedTheme = getThemeFromCookie()
            if (!savedTheme) {
                theme.value = e.matches ? 'dark' : 'light'
            }
        }

        // Добавляем слушатель изменений системной темы
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleSystemThemeChange)
        } else {
            // Fallback для старых браузеров
            mediaQuery.addListener(handleSystemThemeChange)
        }

        // Отслеживаем изменения темы
        watch(theme, (val) => {
            applyTheme(val)
        })

        // Очистка слушателя при размонтировании
        onUnmounted(() => {
            if (mediaQuery.removeEventListener) {
                mediaQuery.removeEventListener('change', handleSystemThemeChange)
            } else {
                mediaQuery.removeListener(handleSystemThemeChange)
            }
        })
    }

    return {
        theme,
        toggleTheme: () => {
            theme.value = theme.value === 'light' ? 'dark' : 'light'
        }
    }
}