// https://nuxt.com/docs/api/configuration/nuxt-config

const ONE_DAY = 60 * 60 * 24 * 1000;
const ONE_WEEK = ONE_DAY * 7;
export default defineNuxtConfig({

  devtools: {
    enabled: true,
    timeline: {
      enabled: true
    }
  },

  css: ['@/assets/css/globals.scss'],
  sourcemap: {
    server: process.env.NODE_ENV !== "production",
    client: process.env.NODE_ENV !== "production",
  },

  runtimeConfig: {
    jwtSecret: process.env.JWT_SECRET,
  },

  modules: [
    'vuetify-nuxt-module',
    '@nuxtjs/device',
    'nuxt-icons',
    '@nuxt/devtools',
    'vue-yandex-maps/nuxt',
    'yandex-metrika-module-nuxt3',
    '@nuxtjs/google-fonts',
    '@nuxt/image',
    '@nuxtjs/seo',
    '@nuxtjs/tailwindcss'
  ],
  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    editorSupport: true
  },
  googleFonts: {
    families: {
      Inter: true,
    }
  },
  sitemap: {
    xsl: false,
    cacheMaxAgeSeconds: 3600,
    sources: [
      '/api/__sitemap__/urls',
    ],
  },
  yandexMaps: {
    apikey: '3f9c10df-563a-4f31-9dc7-32dab70c1e14',
  },

  vite: {
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('vuetify')) return 'vuetify'
              if (id.includes('@videojs-player/vue') || id.includes('video.js')) return 'video'
              if (id.includes('apexcharts') || id.includes('vue3-apexcharts')) return 'charts'
              if (id.includes('v-calendar') || id.includes('@popperjs/core')) return 'calendar'
              if (id.includes('libphonenumber-js')) return 'phone-utils'
              if (id.includes('vue-draggable-next')) return 'vue-draggable-next'
              if (id.includes('swiper')) return 'swiper'
              if (id.includes('@vue')) return 'vue'
            }
          }
        }
      }
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "@/assets/scss/_var.scss" as *;',
        }
      }
    },
  },
  yandexMetrika: {
    id: '96929944',
    clickmap:true,
    trackLinks:true,
    accurateTrackBounce:true,
    webvisor:true,
    consoleLog: false,
    defer: true,
    async: true
  },
  site: {
    url: 'https://aura-tour-abkhazia.ru/',
  },
  vue: {
    propsDestructure: true
  },
  routeRules: {
    '/api/**': {cors: true},
    '/': {
      sitemap: {
        priority: 1,
        changefreq: 'monthly',
        lastmod: new Date().toISOString(),
      },
      prerender: true
    },
    '/hotels': {sitemap: false, robots: false, prerender: true},
    '/admin/**': {sitemap: false, robots: false},
    '/search': {
      sitemap: {
        priority: 0.5,
        changefreq: 'monthly',
        lastmod: new Date().toISOString(),
      },
    },
    '/lk/**': {sitemap: false, robots: false},
    '/obrabotka-personalnyh-dannyh':{
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
      prerender: true
    },
    '/polzovatelskoe-soglashenie': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
      prerender: true
    },
    '/favorites': {sitemap: false, robots: false},
    '/about': {
      sitemap: {
        priority: 0.2,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
      prerender: true
    },
    '/contacts': {
      sitemap: {
        priority: 0.2,
        changefreq: 'never',
        lastmod: new Date().toISOString(),
      },
      prerender: true
    },
    '/help': {
      sitemap: {
        priority: 0.1,
        changefreq: 'yearly',
        lastmod: new Date().toISOString(),
      },
      prerender: true
    },
  },
  vuetify: {
    vuetifyOptions: {
      theme: {
        defaultTheme: 'md3DeepPurpleTheme',
        themes: {
          md3DeepPurpleTheme: {
            dark: false,
            colors: {
              "primary": "#415F91",
              "surfaceTint": "#415F91",
              "onPrimary": "#FFFFFF",
              "primaryContainer": "#506DA0",
              "onPrimaryContainer": "#FFFFFF",
              "secondary": "#2E3647",
              "onSecondary": "#FFFFFF",
              "secondaryContainer": "#646D80",
              "onSecondaryContainer": "#FFFFFF",
              "tertiary": "#452E4A",
              "onTertiary": "#FFFFFF",
              "tertiaryContainer": "#7F6484",
              "onTertiaryContainer": "#FFFFFF",
              "error": "#740006",
              "onError": "#FFFFFF",
              "errorContainer": "#CF2C27",
              "onErrorContainer": "#FFFFFF",
              "background": "#F9F9FF",
              "onBackground": "#191C20",
              "surface": "#F9F9FF",
              "onSurface": "#0F1116",
              "surfaceVariant": "#E0E2EC",
              "onSurfaceVariant": "#33363E",
              "outline": "#4F525A",
              "outlineVariant": "#6A6D75",
              "shadow": "#000000",
              "scrim": "#000000",
              "inverseSurface": "#2E3036",
              "inverseOnSurface": "#F0F0F7",
              "inversePrimary": "#AAC7FF",
              "primaryFixed": "#506DA0",
              "onPrimaryFixed": "#FFFFFF",
              "primaryFixedDim": "#375586",
              "onPrimaryFixedVariant": "#FFFFFF",
              "secondaryFixed": "#646D80",
              "onSecondaryFixed": "#FFFFFF",
              "secondaryFixedDim": "#4C5567",
              "onSecondaryFixedVariant": "#FFFFFF",
              "tertiaryFixed": "#7F6484",
              "onTertiaryFixed": "#FFFFFF",
              "tertiaryFixedDim": "#654C6B",
              "onTertiaryFixedVariant": "#FFFFFF",
              "surfaceDim": "#C5C6CD",
              "surfaceBright": "#F9F9FF",
              "surfaceContainerLowest": "#FFFFFF",
              "surfaceContainerLow": "#F3F3FA",
              "surfaceContainer": "#E7E8EE",
              "surfaceContainerHigh": "#DCDCE3",
              "surfaceContainerHighest": "#D1D1D8"

            }
          }
        }
      },
      defaults: {
        global: {
          // rounded: 'lg', // Скругления оставляем
          density: 'comfortable',
          class: '',
        },
        VBtn: {
          variant: 'flat',
          color: 'surfaceTint',
          rounded: 'pill',
          height: 40,
          elevation: 0,  // Кнопки тоже без теней
          style: 'font-weight: 500',
        },
        VCard: {
          elevation: 0,
          rounded: 'lg',
          color: 'surface',
        },
        VTextField: {
          variant: 'outlined',
          density: 'comfortable',
          rounded: 'md',
          color: 'primary',
          elevation: 0,
        },
        VSheet: {
          // elevation: 0,
          rounded: 'lg',
          color: 'surface',
        },
        VChip: {
          rounded: 'pill', // Вернуть нормальное полное скругление для чипа
          elevation: 0,    // Чтобы без теней
        },
        VAppBar: {
          elevation: 0,
        }
      },
      icons: {
        defaultSet: 'mdi-svg'
      },
      labComponents: ['VDateInput'],
      directives: ['Ripple'],
    },
    moduleOptions: {
      importComposables: false,
      // disableVuetifyStyles: true,
      // styles: { configFile: 'assets/scss/settings.scss' }
    }
  },
  experimental: {
    inlineRouteRules: true,
  },
  nitro: {
    // minify: true,
    // serveStatic: false,
    compressPublicAssets: {
      brotli: true, gzip: true
    },
  },

  features: {
    inlineStyles: false,
  },
  schemaOrg: {
    defaults: false
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'ru'
      },
      titleTemplate: '%s',
      link: [
        {rel: 'apple-touch-icon', sizes: "180x180", href: '/apple-touch-icon.png'},
        {rel: 'icon', sizes: "32x32", type: 'image/png', href: '/favicon-32x32.png'},
        {rel: 'icon', sizes: "16x16", type: 'image/png', href: '/favicon-16x16.png'},
        {rel: 'icon',  type: 'image/x-icon', href: '/favicon.ico'},
        {rel: 'mask-icon', color: "#ffffff", href: '/safari-pinned-tab.svg'},
        {rel: 'manifest', href: '/site.webmanifest'},
      ],
      meta: [
        {name: "msapplication-TileColor", content: "#ffffff"},
        {name: "theme-color", content: "#ffffff"},
        {charset: 'utf-16'},
        {name: 'viewport', content: 'width=device-width, initial-scale=1'},
        {name: 'format-detection', content: 'telephone=no'},
      ],
    },
  },
  compatibilityDate: '2024-09-19',
})