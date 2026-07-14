// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'url';
import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify';
const ONE_DAY = 60 * 60 * 24 * 1000;
const ONE_WEEK = ONE_DAY * 7;
const UI_ONLY_ENABLED = ['1', 'true'].includes((process.env.UI_ONLY || '').toLowerCase());
const UI_ONLY_API_BASE = process.env.UI_ONLY_API_BASE || 'https://aura-tour-abkhazia.ru';
export default defineNuxtConfig({
  // ssr: process.env.NODE_ENV === "production",
  devtools: {
    enabled: true,
    timeline: {
      enabled: false,
    },
  },
  build: {
    transpile: ['vuetify'],
  },
  future: {
    compatibilityVersion: 4,
  },
  dir: {
    app: 'app',
  },
  alias: {
    '#server': fileURLToPath(new URL('./server', import.meta.url)),
  },
  css: [
    './app/assets/css/md3.css',
    './app/assets/css/reset.css',
    './app/assets/css/globals.scss',
    './app/assets/scss/main.scss',
    './app/assets/scss/icons.scss',
  ],
  sourcemap: {
    server: process.env.NODE_ENV !== 'production',
    client: process.env.NODE_ENV !== 'production',
  },

  runtimeConfig: {
    jwtSecret: process.env.JWT_SECRET,
    uiOnlyApiBase: UI_ONLY_API_BASE,
    public: {
      baseUrl: process.env.BASE_URL || 'http://localhost:3000',
      uiOnly: UI_ONLY_ENABLED,
    },
  },

  modules: [
    './modules/ui-only-api-proxy',
    '@nuxtjs/device',
    '@pinia/nuxt',
    '@pinia/colada-nuxt',
    '@nuxt/devtools',
    'vue-yandex-maps/nuxt',
    '@nuxtjs/google-fonts',
    '@nuxt/image',
    '@nuxtjs/seo',
    '@nuxtjs/tailwindcss',
    '@nuxt/eslint',
  ],
  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    editorSupport: true,
  },
  googleFonts: {
    families: {
      Inter: true,
    },
  },
  sitemap: {
    xsl: false,
    cacheMaxAgeSeconds: 3600,
    sources: ['/api/__sitemap__/urls'],
  },
  yandexMaps: {
    apikey: '3f9c10df-563a-4f31-9dc7-32dab70c1e14',
  },

  vite: {
    vue: {
      template: {
        transformAssetUrls,
      },
    },
    plugins: [vuetify({ autoImport: false })],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('vuetify')) return 'vuetify';
              if (id.includes('v-calendar') || id.includes('@popperjs/core')) return 'calendar';
              if (id.includes('libphonenumber-js')) return 'phone-utils';
              if (id.includes('vue-draggable-next')) return 'vue-draggable-next';
              if (id.includes('swiper')) return 'swiper';
              if (id.includes('@vue')) return 'vue';
            }
          },
        },
      },
      sourcemap: process.env.NODE_ENV !== 'production',
    },
    server:
      process.env.NODE_ENV === 'development'
        ? {
            watch: {
              ignored: ['**/node_modules/**', '**/.git/**'],
            },
            proxy: {
              '/uploads': {
                target: 'https://aura-tour-abkhazia.ru',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/uploads/, '/uploads'),
              },
            },
          }
        : {
            watch: {
              ignored: ['**/node_modules/**', '**/.git/**'],
            },
          },
  },
  site: {
    url: 'https://aura-tour-abkhazia.ru/',
  },
  vue: {
    propsDestructure: true,
  },
  routeRules: {
    '/uploads/**': {
      proxy: {
        to: 'https://aura-tour-abkhazia.ru/uploads/**',
      },
    },
    '/**': {
      headers: {
        'Accept-CH': 'Sec-CH-Prefers-Color-Scheme',
      },
    },
    '/api/**': { cors: true },
    '/hotels': { sitemap: false, robots: false },
    '/': {
      prerender: true,
      sitemap: {
        priority: 1,
        changefreq: 'monthly',
        lastmod: new Date().toISOString(),
      },
    },
    '/admin/**': { sitemap: false, robots: false },
    '/search': {
      sitemap: {
        priority: 0.5,
        changefreq: 'monthly',
        lastmod: new Date().toISOString(),
      },
    },
    '/lk/**': { sitemap: false, robots: false },
    '/obrabotka-personalnyh-dannyh': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
    },
    '/polzovatelskoe-soglashenie': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
    },
    '/favorites': { sitemap: false, robots: false },
    '/about': {
      sitemap: {
        priority: 0.2,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
    },
    '/contacts': {
      sitemap: {
        priority: 0.2,
        changefreq: 'never',
        lastmod: new Date().toISOString(),
      },
    },
    '/help': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
    },
  },

  experimental: {
    inlineRouteRules: true,
  },
  nitro: {
    minify: true,
    serveStatic: false,
    compressPublicAssets: {
      brotli: true,
      gzip: true,
    },
    experimental: {
      websocket: true,
    },
  },
  features: {
    inlineStyles: false,
  },
  schemaOrg: {
    defaults: false,
  },
  app: {
    head: {
      htmlAttrs: {
        lang: 'ru',
      },
      titleTemplate: '%s',
      link: [
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'icon', sizes: '32x32', type: 'image/png', href: '/favicon-32x32.png' },
        { rel: 'icon', sizes: '16x16', type: 'image/png', href: '/favicon-16x16.png' },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'mask-icon', color: '#ffffff', href: '/safari-pinned-tab.svg' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
      meta: [
        { name: 'msapplication-TileColor', content: '#ffffff' },
        { name: 'theme-color', content: '#ffffff' },
        { charset: 'utf-16' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
    },
  },
  compatibilityDate: '2025-08-22',
});
