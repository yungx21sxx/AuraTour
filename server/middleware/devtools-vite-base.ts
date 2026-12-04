// DevTools 4 запрашивает пикер как /@id/..., а Vite в Nuxt обслуживает модули только с /_nuxt/.
export default defineEventHandler((event) => {
  if (!import.meta.dev) {
    return
  }

  const url = getRequestURL(event)
  const path = url.pathname

  if (path.startsWith('/@id/') || path.startsWith('/@fs/') || path.startsWith('/@vite/')) {
    return sendRedirect(event, `/_nuxt${path}${url.search}`, 307)
  }
})
