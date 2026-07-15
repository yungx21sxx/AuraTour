import { storeToRefs } from 'pinia';
import { useAuth } from './useAuth';

export const useAuthUser = () => {
  const authStore = useAuth();

  return storeToRefs(authStore).user;
};
