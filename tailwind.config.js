/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './app/app.vue',
    './app/components/**/*.{vue,js,ts}',
    './app/modules/**/*.{vue,js,ts}',
    './app/pages/**/*.{vue,js,ts}',
  ],
  theme: {
    extend: {
      colors: {
        md3: {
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
  plugins: [],
  corePlugins: {
    preflight: false,
  }
}

