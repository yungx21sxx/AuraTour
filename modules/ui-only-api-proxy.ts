import { defineNuxtModule } from '@nuxt/kit';

const DEFAULT_UI_ONLY_API_BASE = 'https://aura-tour-abkhazia.ru';

function isUiOnlyEnabled() {
  return ['1', 'true'].includes((process.env.UI_ONLY || '').toLowerCase());
}

export default defineNuxtModule({
  meta: {
    name: 'ui-only-api-proxy',
    configKey: 'uiOnlyApiProxy',
  },
  setup(_, nuxt) {
    if (!nuxt.options.dev || !isUiOnlyEnabled()) {
      return;
    }

    const runtimeApiBase = nuxt.options.runtimeConfig.uiOnlyApiBase;
    const apiBase =
      typeof runtimeApiBase === 'string' && runtimeApiBase.length > 0
        ? runtimeApiBase
        : DEFAULT_UI_ONLY_API_BASE;
    const normalizedApiBase = apiBase.replace(/\/+$/, '');

    nuxt.options.runtimeConfig.public.uiOnly = true;
    nuxt.options.nitro = nuxt.options.nitro || {};
    nuxt.options.nitro.devProxy = {
      ...nuxt.options.nitro.devProxy,
      '/api': {
        target: `${normalizedApiBase}/api`,
        changeOrigin: true,
      },
    };

    console.info(`[ui-only-api-proxy] Proxying /api/** to ${normalizedApiBase}`);
  },
});
