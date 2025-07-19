export default defineEventHandler(async (event) => {
    // Пропускаем API запросы
    if (event.node.req.url?.startsWith('/api/')) {
        return
    }

    let theme: 'light' | 'dark' = 'light'
    let themeDetectedByHeader = false

    // 1. Проверяем куки
    const themeCookie = getCookie(event, 'theme')
    if (themeCookie === 'light' || themeCookie === 'dark') {
        theme = themeCookie
    } else {
        // 2. Проверяем заголовок Sec-CH-Prefers-Color-Scheme (только Chrome)
        const colorSchemeHeader = getHeader(event, 'sec-ch-prefers-color-scheme')
        if (colorSchemeHeader === 'dark') {
            theme = 'dark'
            themeDetectedByHeader = true
        }
        // 3. По умолчанию светлая тема для первого визита
    }

    // Сохраняем в контексте события
    event.context.userTheme = theme
    event.context.themeDetectedByHeader = themeDetectedByHeader
    
    // Добавляем класс темы к HTML на сервере
    if (event.node.res && !event.node.res.headersSent) {
        // Устанавливаем заголовок для передачи темы в рендер
        setHeader(event, 'x-theme-class', theme)
    }
})