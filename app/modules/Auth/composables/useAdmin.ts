import { useAuthUser } from '~/common/auth/useAuthUser';

export default (): boolean => {
  const user = useAuthUser();
  const roles: string[] = ['ADMIN', 'MANAGER'];

  if (!user.value) {
    return false;
  }

  return roles.includes(user.value.role);
};
