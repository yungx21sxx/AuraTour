import { storeToRefs } from 'pinia'
import { useAuth } from './useAuth'

export function useAuthUser() {
  const authStore = useAuth()

  return storeToRefs(authStore).user
}
