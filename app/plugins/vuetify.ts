import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';
import {VDateInput, VVideo} from "vuetify/labs/components";
import {VPullToRefresh} from "vuetify/labs/components";
import '@mdi/font/css/materialdesignicons.css';
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

export default defineNuxtPlugin(nuxtApp => {
    // Определяем начальную тему
    let initialTheme = 'light'
    
    if (process.server) {
        // На сервере берем тему из контекста
        const serverTheme = nuxtApp.ssrContext?.event.context.userTheme
        if (serverTheme === 'light' || serverTheme === 'dark') {
            initialTheme = serverTheme
        }
    } else {
        // На клиенте берем из куков или useState
        const themeState = useState<'light' | 'dark'>('theme')
        if (themeState.value) {
            initialTheme = themeState.value
        }
    }

    const vuetify = createVuetify({
        components : {
          ...components,
          VDateInput,
          VPullToRefresh,
          VVideo
        },
        directives,
        ssr: true,
        theme: {
          defaultTheme: initialTheme, // Используем определенную тему
          themes: {
            light: {
              dark: false,
              colors: {
                "white": "#FFFFFF",
                "success": "#3d8c3d",
                "red": "#CF2C27",
                "green": "#3d8c3d",
                "blue": "#415F91",
                "info": "#AAC7FF",
                "warning": "#FFA500",

                "primary": "#535A92",
                "surfaceTint": "#535A92",
                "onPrimary": "#FFFFFF",
                "primaryContainer": "#DFE0FF",
                "onPrimaryContainer": "#3B4279",
                "secondary": "#5B5D72",
                "onSecondary": "#FFFFFF",
                "secondaryContainer": "#E0E1F9",
                "onSecondaryContainer": "#434559",
                "tertiary": "#4f2b3b",
                "onTertiary": "#ffffff",
                "tertiaryContainer": "#8c6072",
                "onTertiaryContainer": "#ffffff",
                "error": "#BA1A1A",
                "onError": "#FFFFFF",
                "errorContainer": "#FFDAD6",
                "onErrorContainer": "#93000A",
                "background": "#ffffff",
                "onBackground": "#1B1B21",
                "surface": "#FBF8FF",
                "onSurface": "#1B1B21",
                "surfaceVariant": "#E3E1EC",
                "onSurfaceVariant": "#46464F",
                "outline": "#777680",
                "outlineVariant": "#C7C5D0",
                "shadow": "#000000",
                "scrim": "#000000",
                "inverseSurface": "#303036",
                "inverseOnSurface": "#F2EFF7",
                "inversePrimary": "#BCC3FF",
                "primaryFixed": "#DFE0FF",
                "onPrimaryFixed": "#0D154B",
                "primaryFixedDim": "#BCC3FF",
                "onPrimaryFixedVariant": "#3B4279",
                "secondaryFixed": "#E0E1F9",
                "onSecondaryFixed": "#181A2C",
                "secondaryFixedDim": "#C4C5DD",
                "onSecondaryFixedVariant": "#434559",
                "tertiaryFixed": "#FFD7F0",
                "onTertiaryFixed": "#2D1127",
                "tertiaryFixedDim": "#E6BAD7",
                "onTertiaryFixedVariant": "#5D3C54",
                "surfaceDim": "#DBD9E0",
                "surfaceBright": "#FBF8FF",
                "surfaceContainerLowest": "#FFFFFF",
                "surfaceContainerLow": "#F5F2FA",
                "surfaceContainer": "#EFEDF4",
                "surfaceContainerHigh": "#E9E7EF",
                "surfaceContainerHighest": "#E4E1E9"
              }
            },
            dark: {
              dark: true,
              colors:  {
                "white": "#FFFFFF",
                "success": "#3d8c3d",
                "red": "#CF2C27",
                "green": "#3d8c3d",
                "blue": "#415F91",
                "info": "#AAC7FF",
                "warning": "#FFA500",

                "primary": "#BCC3FF",
                "surfaceTint": "#BCC3FF",
                "onPrimary": "#242C61",
                "primaryContainer": "#3B4279",
                "onPrimaryContainer": "#DFE0FF",
                "secondary": "#C4C5DD",
                "onSecondary": "#2D2F42",
                "secondaryContainer": "#434559",
                "onSecondaryContainer": "#E0E1F9",
                "tertiary": "#E6BAD7",
                "onTertiary": "#45263D",
                "tertiaryContainer": "#5D3C54",
                "onTertiaryContainer": "#FFD7F0",
                "error": "#FFB4AB",
                "onError": "#690005",
                "errorContainer": "#93000A",
                "onErrorContainer": "#FFDAD6",
                "background": "#131318",
                "onBackground": "#E4E1E9",
                "surface": "#29292F",
                "onSurface": "#E4E1E9",
                "surfaceVariant": "#46464F",
                "onSurfaceVariant": "#C7C5D0",
                "outline": "#90909A",
                "outlineVariant": "#46464F",
                "shadow": "#000000",
                "scrim": "#000000",
                "inverseSurface": "#E4E1E9",
                "inverseOnSurface": "#303036",
                "inversePrimary": "#535A92",
                "primaryFixed": "#DFE0FF",
                "onPrimaryFixed": "#0D154B",
                "primaryFixedDim": "#BCC3FF",
                "onPrimaryFixedVariant": "#3B4279",
                "secondaryFixed": "#E0E1F9",
                "onSecondaryFixed": "#181A2C",
                "secondaryFixedDim": "#C4C5DD",
                "onSecondaryFixedVariant": "#434559",
                "tertiaryFixed": "#FFD7F0",
                "onTertiaryFixed": "#2D1127",
                "tertiaryFixedDim": "#E6BAD7",
                "onTertiaryFixedVariant": "#5D3C54",
                "surfaceDim": "#131318",
                "surfaceBright": "#39393F",
                "surfaceContainerLowest": "#0D0E13",
                "surfaceContainerLow": "#1B1B21",
                "surfaceContainer": "#1F1F25",
                "surfaceContainerHigh": "#29292F",
                "surfaceContainerHighest": "#34343A"
              },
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
        defaultSet: 'mdi',
        aliases,
        sets: {
          mdi,
        },
      },
    });

    nuxtApp.vueApp.use(vuetify);
});