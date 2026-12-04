import type { ISeoPage } from '~/modules/Search/types/response.types'

export interface BreadcrumbItem {
  title: string
  disabled: boolean
  href: string
}

const BASE_URL = 'https://aura-tour-abkhazia.ru'

export default function useSchemaOrg() {
  const buildBreadcrumbSchema = (breadcrumbs: BreadcrumbItem[]) => ({
    '@type': 'BreadcrumbList',
    'itemListElement': breadcrumbs.map((breadcrumb, index) => ({
      '@type': 'ListItem',
      'position': index + 1,
      'name': breadcrumb.title,
      'item': BASE_URL + breadcrumb.href
    }))
  })

  const buildDefaultSchema = ({
    title,
    description,
    breadcrumbs,
    canonicalUrl
  }: {
    title: string
    description: string
    breadcrumbs: BreadcrumbItem[]
    canonicalUrl?: string
  }) => ({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    'name': title,
    description,
    'url': canonicalUrl || BASE_URL,
    'breadcrumb': buildBreadcrumbSchema(breadcrumbs)
  })

  const buildSeoPageSchema = ({
    seoPage,
    breadcrumbs
  }: {
    seoPage: ISeoPage
    breadcrumbs: BreadcrumbItem[]
  }) => ({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    'name': seoPage.title,
    'description': seoPage.description,
    'url': `${BASE_URL}${seoPage.path}`,
    'lastReviewed': seoPage.lastModified,
    'isPartOf': {
      '@type': 'WebSite',
      'name': 'Аура Тур Абхазия',
      'url': `${BASE_URL}/`
    },
    'breadcrumb': buildBreadcrumbSchema(breadcrumbs),
    'contactPoint': {
      '@type': 'ContactPoint',
      'telephone': '+7 (940) 997-67-02',
      'contactType': 'customer service',
      'email': 'lana.2015lana@mail.ru',
      'availableLanguage': ['Russian']
    },
    'makesOffer': [
      {
        '@type': 'Offer',
        'itemOffered': {
          '@type': 'Service',
          'name': 'Авторские туры по Абхазии',
          'description':
            'Полностью организуем ваш отдых: от встречи в аэропорту до проживания и экскурсий. Подпишитесь на наш Телеграм-канал, чтобы первыми узнавать о новых турах и предложениях.'
        }
      },
      {
        '@type': 'Offer',
        'itemOffered': {
          '@type': 'Service',
          'name': 'Трансферы',
          'description': 'Организация трансферов из Адлера и Сочи, а также передвижение по Абхазии.'
        }
      },
      {
        '@type': 'Offer',
        'itemOffered': {
          '@type': 'Service',
          'name': 'Персональный подбор жилья',
          'description':
            'Индивидуальный подбор квартир, гостевых домов и отелей в Абхазии под бюджет и цели поездки.'
        }
      },
      {
        '@type': 'Offer',
        'itemOffered': {
          '@type': 'Service',
          'name': 'Экскурсии по Абхазии',
          'description':
            'Индивидуальные и групповые экскурсии по природным и культурным достопримечательностям Абхазии.'
        }
      },
      {
        '@type': 'Offer',
        'itemOffered': {
          '@type': 'Service',
          'name': 'Трансферы',
          'description': 'Организация трансферов из Адлера и Сочи, а также передвижение по Абхазии.'
        }
      }
    ],
    'sameAs': [
      'https://www.instagram.com/aura_tur_abkhazia',
      'https://vk.com/aura_tourr',
      'https://t.me/laura_tour'
    ],
    'about': {
      '@type': 'LodgingBusiness',
      'name': seoPage.title,
      'address': seoPage.city
        ? {
            '@type': 'PostalAddress',
            'addressLocality': seoPage.city.name,
            'addressCountry': 'Абхазия'
          }
        : undefined
    }
  })

  return {
    buildBreadcrumbSchema,
    buildDefaultSchema,
    buildSeoPageSchema
  }
}
