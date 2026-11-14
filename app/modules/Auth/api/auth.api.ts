import { apiFetch } from '~/common/api/client';
import type { TAuthTypes } from '~/modules/Auth/types/auth.types';
import type { LoginDTO, RegistrationDTO, VerifyAuthDTO } from '~/modules/Auth/types/dto.types';
import type { IAuthUser } from '~/modules/Auth/types/user.types';

export class AuthAPI {
  static async verifyAuth(authType: TAuthTypes, dto: VerifyAuthDTO): Promise<IAuthUser> {
    const url = authType === 'LOGIN' ? '/api/auth/verify/login' : '/api/auth/verify/register';
    return apiFetch(url, {
      method: 'POST',
      body: dto,
      alerts: true,
      successMessege: 'Вы успешно вошли в свой аккаунт',
    });
  }

  static async login(dto: LoginDTO) {
    return apiFetch('/api/auth/login', {
      method: 'POST',
      body: dto,
    });
  }

  static async registration(dto: RegistrationDTO) {
    return apiFetch('/api/auth/register', {
      method: 'POST',
      body: dto,
    });
  }

  static async logout() {
    return apiFetch('/api/auth/logout');
  }

  static async fetchProfile(): Promise<IAuthUser> {
    return apiFetch('/api/auth/profile');
  }
}
