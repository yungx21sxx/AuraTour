import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';
import {VDateInput} from "vuetify/labs/components";
import {VPullToRefresh} from "vuetify/labs/components";
import '@mdi/font/css/materialdesignicons.css';
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

// import '@/assets/css/globals.scss';



export default defineNuxtPlugin(nuxtApp => {
    const vuetify = createVuetify({
        components : {
          ...components,
          VDateInput,
          VPullToRefresh
        },
        directives,
        ssr: true,
        theme: {
          defaultTheme: 'md3DeepPurpleTheme',
          themes: {
            md3DeepPurpleTheme: {
              dark: false,
              colors: {
                "white": "#FFFFFF",
                "success": "#3d8c3d",
                "red": "#CF2C27",
                "green": "#3d8c3d",
                "blue": "#415F91",
                "info": "#AAC7FF",
                "warning": "#FFA500",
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
        defaultSet: 'mdi',
        aliases,
        sets: {
          mdi,
        },
      },
    });

    nuxtApp.vueApp.use(vuetify);
});