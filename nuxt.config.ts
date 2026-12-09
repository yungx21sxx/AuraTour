// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'node:url'
import { VueTracer } from 'vite-plugin-vue-tracer'

const UI_ONLY_ENABLED = ['1', 'true'].includes((process.env.UI_ONLY || '').toLowerCase())
const UI_ONLY_API_BASE = process.env.UI_ONLY_API_BASE || 'https://aura-tour-abkhazia.ru'
const SITE_URL = 'https://aura-tour-abkhazia.ru'
const SITE_NAME = 'Аура Тур'
const SITE_DESCRIPTION
  = 'Бронирование жилья в Абхазии: квартиры, гостевые дома, отели и коттеджи с персональным сопровождением.'
const RESOLVED_SEO_BUILD_IMPORTS = [
  '#nuxtseo/h3',
  '#nuxtseo/nitro',
  '#og-image-virtual/tw4-theme.mjs',
  'nuxt-site-config/urls'
]

export default defineNuxtConfig({
  devtools: {
    enabled: true,
    // Встроенный пикер DevTools 4 только подсвечивает элемент и не открывает файл.
    componentInspector: false,
    timeline: {
      enabled: true
    }
  },
  dir: {
    app: 'app'
  },
  alias: {
    '#server': fileURLToPath(new URL('./server', import.meta.url))
  },
  css: [
    '~/assets/css/main.css',
    '~/assets/css/reset.css',
    '~/assets/css/globals.scss',
    '~/assets/scss/main.scss',
    '~/assets/scss/icons.scss'
  ],
  sourcemap: {
    server: process.env.NODE_ENV !== 'production',
    client: process.env.NODE_ENV !== 'production'
  },

  runtimeConfig: {
    jwtSecret: process.env.JWT_SECRET,
    uiOnlyApiBase: UI_ONLY_API_BASE,
    public: {
      baseUrl: process.env.BASE_URL || 'http://localhost:3000',
      uiOnly: UI_ONLY_ENABLED
    }
  },

  modules: [
    './modules/ui-only-api-proxy',
    '@nuxt/ui',
    '@nuxtjs/device',
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt',
    '@pinia/colada-nuxt',
    '@nuxt/devtools',
    'vue-yandex-maps/nuxt',
    '@nuxtjs/google-fonts',
    '@nuxt/image',
    '@nuxtjs/seo',
    'nuxt-charts'
  ],
  ui: {
    fonts: false,
    colorMode: false,
    theme: {
      colors: [
        'primary',
        'secondary',
        'tertiary',
        'info',
        'success',
        'warning',
        'error'
      ]
    }
  },
  nuxtCharts: {
    global: false,
    include: ['AreaChart', 'DonutChart']
  },
  googleFonts: {
    families: {
      Inter: true
    }
  },
  sitemap: {
    xsl: false,
    minify: true,
    credits: false,
    autoLastmod: false,
    cacheMaxAgeSeconds: 3600,
    sources: ['/api/__sitemap__/urls']
  },
  robots: {
    credits: false,
    blockNonSeoBots: true,
    disallow: [
      '/admin/**',
      '/api/**',
      '/auth-tg/**',
      '/favorites',
      '/lk/**'
    ]
  },
  seo: {
    automaticDefaults: true,
    automaticOgAndTwitterTags: true,
    canonicalLowercase: true,
    meta: {
      ogDescription: SITE_DESCRIPTION,
      ogImage: '/seo/gagra.webp',
      ogImageAlt: 'Отдых и жильё в Абхазии',
      ogLocale: 'ru_RU',
      twitterCard: 'summary_large_image'
    }
  },
  yandexMaps: {
    apikey: '3f9c10df-563a-4f31-9dc7-32dab70c1e14'
  },

  vite: {
    plugins: [
      VueTracer({
        viteDevtools: { onPick: 'open-in-editor' }
      })
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('v-calendar') || id.includes('@popperjs/core'))
                return 'calendar'
              if (id.includes('libphonenumber-js'))
                return 'phone-utils'
              if (id.includes('vue-draggable-next'))
                return 'vue-draggable-next'
              if (id.includes('swiper'))
                return 'swiper'
              if (id.includes('@vue'))
                return 'vue'
            }
          }
        }
      },
      sourcemap: process.env.NODE_ENV !== 'production'
    },
    server:
      process.env.NODE_ENV === 'development'
        ? {
            watch: {
              ignored: ['**/node_modules/**', '**/.git/**']
            }
          }
        : {
            watch: {
              ignored: ['**/node_modules/**', '**/.git/**']
            }
          }
  },
  site: {
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    defaultLocale: 'ru',
    indexable: process.env.NODE_ENV === 'production'
  },
  vue: {
    propsDestructure: true
  },
  routeRules: {
    '/uploads/**': {
      proxy: {
        to: 'https://aura-tour-abkhazia.ru/uploads/**'
      }
    },
    '/alean-uploads/**': {
      proxy: {
        to: 'https://aura-tour-abkhazia.ru/alean-uploads/**'
      }
    },
    '/**': {
      headers: {
        'Accept-CH': 'Sec-CH-Prefers-Color-Scheme'
      }
    },
    '/booking/**': {
      ssr: false
    },
    '/api/**': { cors: true },
    '/hotels': { sitemap: false, robots: false },
    '/': {
      prerender: true,
      sitemap: {
        priority: 1,
        changefreq: 'monthly'
      }
    },
    '/admin/**': { sitemap: false, robots: false, ssr: false },
    '/search': {
      sitemap: {
        priority: 0.5,
        changefreq: 'monthly'
      }
    },
    '/lk/**': { sitemap: false, robots: false, ssr: false },
    '/obrabotka-personalnyh-dannyh': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly'
      }
    },
    '/polzovatelskoe-soglashenie': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly'
      }
    },
    '/favorites': { sitemap: false, robots: false },
    '/about': {
      sitemap: {
        priority: 0.2,
        changefreq: 'yearly'
      }
    },
    '/contacts': {
      sitemap: {
        priority: 0.2,
        changefreq: 'never'
      }
    },
    '/help': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly'
      }
    }
  },

  experimental: {
    inlineRouteRules: true
  },
  nitro: {
    minify: true,
    serveStatic: false,
    rollupConfig: {
      onwarn(warning, warn) {
        if (RESOLVED_SEO_BUILD_IMPORTS.some(id => warning.message.includes(id))) {
          return
        }

        if (
          ['CIRCULAR_DEPENDENCY', 'EVAL'].includes(warning.code ?? '')
          || warning.message.includes('Unsupported source map comment')
        ) {
          return
        }

        warn(warning)
      }
    },
    compressPublicAssets: {
      brotli: true,
      gzip: true
    },
    experimental: {
      websocket: true
    }
  },
  features: {
    inlineStyles: false
  },
  schemaOrg: {
    defaults: true,
    identity: {
      '@type': 'TravelAgency',
      'name': SITE_NAME,
      'alternateName': 'Аура Тур Абхазия',
      'description': SITE_DESCRIPTION,
      'url': SITE_URL,
      'logo': `${SITE_URL}/android-chrome-256x256.png`,
      'image': `${SITE_URL}/seo/gagra.webp`,
      'telephone': '+7 (940) 997-67-02',
      'email': 'lana.2015lana@mail.ru',
      'priceRange': '₽₽',
      'areaServed': 'Абхазия',
      'address': {
        '@type': 'PostalAddress',
        'addressCountry': 'Абхазия',
        'addressLocality': 'Гудаута',
        'streetAddress': 'ул. Очамчирская, 90'
      },
      'sameAs': [
        'https://www.instagram.com/aura_tur_abkhazia',
        'https://vk.com/aura_tourr',
        'https://t.me/laura_tour'
      ]
    }
  },
  app: {
    head: {
      title: `${SITE_NAME} — жильё и отдых в Абхазии`,
      htmlAttrs: {
        lang: 'ru'
      },
      titleTemplate: '%s',
      link: [
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        {
          rel: 'icon',
          sizes: '32x32',
          type: 'image/png',
          href: '/favicon-32x32.png'
        },
        {
          rel: 'icon',
          sizes: '16x16',
          type: 'image/png',
          href: '/favicon-16x16.png'
        },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'mask-icon', color: '#ffffff', href: '/safari-pinned-tab.svg' },
        { rel: 'manifest', href: '/site.webmanifest' }
      ],
      meta: [
        { name: 'msapplication-TileColor', content: '#ffffff' },
        { name: 'theme-color', content: '#ffffff' },
        { name: 'format-detection', content: 'telephone=no' }
      ]
    }
  },
  compatibilityDate: '2025-08-22'
})
