import { isListingPath } from '~/common/navigation/listingFromCatalog'

export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.server || useNuxtApp().isHydrating || useDevice().isMobile)
    return

  if (isListingPath(from.path) && from.path === to.path)
    return

  return navigateTo(to.fullPath, { external: true })
})
