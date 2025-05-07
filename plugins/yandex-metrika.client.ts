export default defineNuxtPlugin((nuxtApp) => {
    if (process.env.NODE_ENV === 'production') {
        requestIdleCallback(() => {
            if (!document.getElementById('yandex-metrika')) {
                const script = document.createElement('script')
                script.src = 'https://mc.yandex.ru/metrika/tag.js'
                script.async = true
                script.id = 'yandex-metrika'
                document.head.appendChild(script)

                window.ym = window.ym || function () {
                    (window.ym.a = window.ym.a || []).push(arguments)
                }
                window.ym.l = 1 * new Date()

                window.ym(96929944, 'init', {
                    clickmap: true,
                    trackLinks: true,
                    accurateTrackBounce: true,
                    webvisor: true
                })
            }
        }, { timeout: 2000 })
    }
})