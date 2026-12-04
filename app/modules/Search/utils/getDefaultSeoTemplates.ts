export type SeoTemplate
  = | { title: string, description: string }
    | { title: (cityName: string) => string, description: (cityName: string) => string }
    | {
      title: (cityName: string, typeName: string) => string
      description: (cityName: string, typeName: string) => string
    }
    | { title: (typeName: string) => string, description: (typeName: string) => string }

export interface DefaultSeoTemplates {
  'ALL': { title: string, description: string }
  'CITY-ONLY': { title: (cityName: string) => string, description: (cityName: string) => string }
  'CITY-LISTING-TYPE': {
    title: (cityName: string, typeName: string) => string
    description: (cityName: string, typeName: string) => string
  }
  'LISTING-TYPE-ONLY': {
    title: (typeName: string) => string
    description: (typeName: string) => string
  }
}

export function getDefaultSeoTemplates(): DefaultSeoTemplates {
  return {
    'ALL': {
      title: 'Поиск жилья в Абхазии — все объекты для отдыха у моря',
      description:
      'Ищете жилье в Абхазии? Мы предлагаем широкий выбор квартир, домов, гостевых домов и отелей. Удобный поиск по цене, локации и удобствам. Бронируйте с гарантией лучшей цены!'
    },
    'CITY-ONLY': {
      title: (cityName: string) => `${cityName} 2025 | Жилье посуточно у моря`,
      description: (cityName: string) =>
        `${cityName} 2025, жилье посуточно. Квартиры посуточно, гостиницы, гостевые дома. Персональный подбор жилья, трансферы и экскурсии. Цены от 1 000₽/сутки!`
    },
    'CITY-LISTING-TYPE': {
      title: (cityName: string, typeName: string) => `${typeName} в ${cityName} 2025 | Бронирование`,
      description: (cityName: string, typeName: string) =>
        `${typeName} в ${cityName} по лучшим ценам. Широкий выбор, фото, отзывы. Бронируйте онлайн с гарантией лучшей цены!`
    },
    'LISTING-TYPE-ONLY': {
      title: (typeName: string) => `${typeName} в Абхазии 2025 | Каталог жилья`,
      description: (typeName: string) =>
        `Большой выбор ${typeName.toLowerCase()} в Абхазии. Сравните цены, посмотрите фото, читайте отзывы. Бронируйте с гарантией лучшей цены!`
    }
  }
}
