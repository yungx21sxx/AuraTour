import type { ComputedRef } from 'vue';
import useSchemaOrg from '~/modules/Search/composables/useSchemaOrg';
import useSearchSeo from '~/modules/Search/composables/useSearchSeo';
import useSeoBreadcrumbs from '~/modules/Search/composables/useSeoBreadcrumbs';
import type { TSearchType } from '~/modules/Search/types/search.types';

export default async function useSearchHead(input: {
  searchType: ComputedRef<TSearchType>;
  citySlug: ComputedRef<string | null>;
  typeSlug: ComputedRef<string | null>;
}) {
  const searchSeo = useSearchSeo();
  const { breadcrumbs } = useSeoBreadcrumbs();
  const { buildDefaultSchema, buildSeoPageSchema } = useSchemaOrg();

  const seoPayload = computed(() =>
    searchSeo.buildSeoPayload({
      searchType: input.searchType.value,
      citySlug: input.citySlug.value,
      typeSlug: input.typeSlug.value,
    }),
  );

  const schema = computed(() => {
    const seoPage = searchSeo.seoPage.value;

    if (seoPage) {
      return buildSeoPageSchema({
        seoPage,
        breadcrumbs: breadcrumbs.value,
      });
    }

    return buildDefaultSchema({
      title: seoPayload.value.meta.title,
      description: seoPayload.value.meta.description,
      breadcrumbs: breadcrumbs.value,
      canonicalUrl: import.meta.client ? window.location.href : undefined,
    });
  });

  useSeoMeta({
    title: () => seoPayload.value.meta.title,
    description: () => seoPayload.value.meta.description,
    ogTitle: () => seoPayload.value.meta.ogTitle,
    ogDescription: () => seoPayload.value.meta.ogDescription,
    ogImage: () => seoPayload.value.meta.ogImage,
  });

  useHead({
    script: computed(() => [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify(schema.value),
      },
    ]),
  });

  await searchSeo.fetchSeoPage(input.citySlug.value, input.typeSlug.value);
}
