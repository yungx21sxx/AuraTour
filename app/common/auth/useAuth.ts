import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { hasRequiredScopes as checkRequiredScopes, SCOPES } from '#shared/auth/scopes';
import { AuthAPI } from '~/modules/Auth/api/auth.api';
import type { IAuthUser, TUserRoles } from '~/modules/Auth/types/user.types';

export const useAuth = defineStore('auth', () => {
  const user = ref<IAuthUser | null>(null);
  const isLoading = ref(false);
  const isInitialized = ref(false);
  let refreshPromise: Promise<IAuthUser | null> | null = null;

  const isAuth = computed(() => Boolean(user.value));
  const role = computed<TUserRoles | null>(() => user.value?.role ?? null);
  const isAdmin = computed(() => role.value === SCOPES.ADMIN);
  const isManager = computed(() => role.value === SCOPES.MANAGER);
  const isTourist = computed(() => role.value === SCOPES.TOURIST);
  const isLandlord = computed(() => role.value === SCOPES.LANDLORD);

  const hasRequiredScopes = (requiredScopes: SCOPES[]) => {
    return checkRequiredScopes(requiredScopes, user.value);
  };

  const setAuthUser = (nextUser: IAuthUser | null) => {
    user.value = nextUser;
    isInitialized.value = true;
  };

  const logout = async () => {
    try {
      await AuthAPI.logout();
    } finally {
      setAuthUser(null);
    }
  };

  const refreshAuthUser = async () => {
    if (refreshPromise) {
      return refreshPromise;
    }

    refreshPromise = (async () => {
      isLoading.value = true;

      try {
        const nextUser = await AuthAPI.fetchProfile();
        setAuthUser(nextUser);

        return nextUser;
      } catch {
        setAuthUser(null);

        return null;
      } finally {
        isLoading.value = false;
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  };

  const initializeAuthUser = async () => {
    if (isInitialized.value && (import.meta.server || user.value)) {
      return user.value;
    }

    return refreshAuthUser();
  };

  return {
    user,
    isLoading,
    isInitialized,
    role,
    isAuth,
    isAdmin,
    isManager,
    isTourist,
    isLandlord,
    hasRequiredScopes,
    setAuthUser,
    initializeAuthUser,
    logout,
    refreshAuthUser,
  };
});
