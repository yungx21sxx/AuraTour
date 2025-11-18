import { useAuth } from '~/modules/Auth/composables/useAuth';

export default defineNuxtPlugin(async () => {
  if (import.meta.client) return;

  const { fetchProfile } = useAuth();
  const authToken = useCookie('auth_token');

  if (authToken.value) {
    await fetchProfile();
  }
});
