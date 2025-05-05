import {
    Hct,
    SchemeContent,
    SchemeExpressive,
    SchemeFidelity,
    SchemeMonochrome,
    SchemeNeutral,
    SchemeTonalSpot,
    SchemeVibrant,
    MaterialDynamicColors,
    DynamicScheme,
    DynamicColor,
    argbFromHex,
    hexFromArgb
} from '@material/material-color-utilities'
import kebabCase from 'just-kebab-case'

export function getDynamicColors(scheme: DynamicScheme) {
    const tokens = Object.keys(MaterialDynamicColors) as (keyof typeof MaterialDynamicColors)[]
    return Object.fromEntries(
        tokens
            .map((token) => {
                const key = kebabCase(token)
                const value = MaterialDynamicColors[token] as DynamicColor
                if (!value.getArgb) return [key, null]
                return [key, hexFromArgb(value.getArgb(scheme))]
            })
            .filter(([, value]) => value !== null)
    )
}

export type SchemeType = 'Content' | 'Expressive' | 'Fidelity' | 'Monochrome' | 'Neutral' | 'Tonal' | 'Vibrant'

export function vuetifyThemeFromColor(options: {
    color: string, // hex
    dark: boolean,
    scheme: SchemeType,
    contrast: number
}) {
    const colors = getColors(options.color, options.dark, options.scheme, options.contrast)

    if (options.dark) {
        colors['on-inverse-primary'] = colors['primary']
        for (const code of ['primary', 'secondary', 'tertiary']) {
            colors[`${code}-container`] = colors[`on-${code}-fixed-variant`]
            colors[`on-${code}-container`] = colors[`${code}-fixed`]
            colors[`${code}-fixed-variant`] = colors[`${code}-fixed`]
        }

        const errorColors = getColors(colors['error'], options.dark, 'Vibrant', options.contrast)
        colors['error-container'] = errorColors['on-primary-fixed-variant']
        colors['on-error-container'] = errorColors['primary']
    } else {
        for (const code of ['primary', 'secondary', 'tertiary']) {
            colors[`${code}-container`] = colors[`${code}-fixed`]
            colors[`on-${code}-container`] = colors[`on-${code}-fixed`]
        }

        const errorColors = getColors(colors['error'], options.dark, 'Vibrant', options.contrast)
        colors['on-error-container'] = errorColors['on-primary-fixed']
    }

    return {
        dark: options.dark,
        colors,
        variables: {}
    }
}


export function getColors(
    hex: string,
    dark: boolean,
    type: SchemeType = 'Tonal',
    contrast = .3
) {
    const source = Hct.fromInt(argbFromHex(hex))
    const scheme = (() => {
        switch (type) {
            case 'Content': return new SchemeContent(source, dark, contrast)
            case 'Expressive': return new SchemeExpressive(source, dark, contrast)
            case 'Fidelity': return new SchemeFidelity(source, dark, contrast)
            case 'Monochrome': return new SchemeMonochrome(source, dark, contrast)
            case 'Neutral': return new SchemeNeutral(source, dark, contrast)
            case 'Tonal': return new SchemeTonalSpot(source, dark, contrast)
            case 'Vibrant': return new SchemeVibrant(source, dark, contrast)
            default: return new SchemeTonalSpot(source, dark, contrast)
        }
    })()
    return getDynamicColors(scheme)
}
