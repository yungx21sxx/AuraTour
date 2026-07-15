import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';

declare global {
  interface Window {
    ym?: ((id: number, action: string, options?: Record<string, unknown>) => void) & {
      a?: IArguments[];
      l?: number;
    };
  }
}

export default defineNuxtPlugin(() => {
  const authUser = useAuthUser();
  if (authUser.value && ['ADMIN', 'MANAGER', 'LANDLORD'].includes(authUser.value.role)) return;

  if (process.env.NODE_ENV === 'production') {
    setTimeout(() => {
      if (!document.getElementById('yandex-metrika')) {
        const script = document.createElement('script');
        script.src = 'https://mc.yandex.ru/metrika/tag.js';
        script.async = true;
        script.id = 'yandex-metrika';
        document.head.appendChild(script);

        const ym: NonNullable<Window['ym']> =
          window.ym ||
          function () {
            (ym.a = ym.a || []).push(arguments);
          };
        window.ym = ym;
        ym.a = ym.a || [];
        ym.l = Date.now();

        ym(96929944, 'init', {
          clickmap: true,
          trackLinks: true,
          accurateTrackBounce: true,
          webvisor: true,
        });
      }
    }, 2000);
  }
});
