export default defineNuxtPlugin(() => {
    // Этот плагин выполняется только на клиенте
    // Проверяем, есть ли уже сохраненная тема в куках
    const getCookie = (name: string) => {
        const match = document.cookie.match(/(?:^|;\s*)theme=(light|dark)/)
        return match?.[1] as 'light' | 'dark' | null
    }

    const setCookie = (name: string, value: string) => {
        document.cookie = `${name}=${value}; path=/; max-age=31536000` // 1 год
    }

    const existingTheme = getCookie('theme')

    // Если темы нет в куках, определяем по предпочтениям пользователя
    if (!existingTheme) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        const detectedTheme = prefersDark ? 'dark' : 'light'

        // Сохраняем определенную тему в куки
        setCookie('theme', detectedTheme)

        // Обновляем состояние темы в Nuxt
        const themeState = useState<'light' | 'dark'>('theme')
        themeState.value = detectedTheme

        // Если тема отличается от серверной (light по умолчанию),
        // перезагружаем страницу для правильного SSR
        if (detectedTheme === 'dark') {
            // Небольшая задержка, чтобы куки успели сохраниться
            setTimeout(() => {
                window.location.reload()
            }, 50)
        }
    }
})