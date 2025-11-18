import { useAuthUser } from './useAuthUser';
import { AuthAPI } from '~/modules/Auth/api/auth.api';
import type { IAuthUser } from '~/modules/Auth/types/user.types';

export const useAuth = () => {
  const authUser = useAuthUser();

  const setAuthUser = (user: IAuthUser | null) => {
    authUser.value = user;
  };

  const logout = async () => {
    await AuthAPI.logout();
    setAuthUser(null);
  };

  const fetchProfile = async () => {
    try {
      const data = await AuthAPI.fetchProfile();
      if (data) {
        setAuthUser(data);
      }
    } catch (error: unknown) {
      setAuthUser(null);
    }
  };

  return {
    logout,
    fetchProfile,
    setAuthUser,
  };
};
