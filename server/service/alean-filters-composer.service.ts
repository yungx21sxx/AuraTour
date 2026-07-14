import { prisma } from '#server/service/prisma.service';
import type { ContentTreeType } from '#shared/types/response/alean.response';

type AleanMealLike = {
  System: string | null;
  Kind: string | null;
};

type AleanListingFilterSource = {
  id: number;
  aleanListingData: {
    InfrastructureObjectList: unknown;
    MealList: AleanMealLike[];
  } | null;
};

type FilterItem = {
  id: number;
  name: string;
  value: string;
};

type FoodMapEntry = {
  system: string | null;
  kind: string | null;
  listingIds: number[];
};

export type AleanFiltersComposerResult = {
  infrastructureLinksCreated: number;
  foodLinksCreated: number;
  unmatchedInfrastructureNames: string[];
  unmatchedFoodEntries: string[];
};

export const infrastructureAliasesByFilterValue: Record<string, string[]> = {
  pool: ['Бассейны', 'Бассейн', 'Аквазона'],
  spa: [
    'СПА-центр',
    'SPA-центр',
    'Спа-центр',
    'Салон красоты',
    'Косметологический кабинет',
    'Медицинский центр',
    'Спелеокамера',
  ],
  sauna: ['Бани и сауны', 'Сауна', 'Баня', 'Хаммам'],
  secure_parking: ['Охраняемая парковка', 'Парковка', 'Автостоянка', 'Стоянка'],
  equipped_beach: ['Оборудованный пляж', 'Пляж', 'Собственный пляж', 'Частный пляж'],
  gym: ['Фитнес-зал', 'Тренажерный зал', 'Спортзал'],
  bbq: ['Мангальная зона', 'Зона барбекю', 'Барбекю', 'Мангал'],
  park: ['Парковая территория', 'Парк', 'Сад'],
  massage: ['Массажный кабинет', 'Массаж'],
  shop: ['Магазины', 'Магазин', 'Мини-маркет'],
  bank: ['Банкомат', 'Терминал по приему оплат'],
};

export const foodAliasesByFilterValue: Record<string, string[]> = {
  kitchen: ['Без питания'],
  restaurant: ['За дополнительную плату'],
  breakfast: ['Завтрак'],
  '2-times': [
    '2-разовое',
    '2-разовое (завтрак+обед)',
    '2-разовое (завтрак+ужин)',
    '2-разовое (обед+ужин)',
  ],
  'all-inclusive': ['3-разовое', '«Все включено»: 3-разовое', '«Ультра все включено»: 3-разовое'],
  all: ['шведский стол', 'меню с элементами шведского стола'],
};

function normalizeValue(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[«»"]/g, '')
    .replace(/\s+/g, ' ');
}

function normalizeMealPart(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const normalizedValue = value.trim().replace(/\s+/g, ' ');

  return normalizedValue.length > 0 ? normalizedValue : null;
}

function isContentTreeTypeArray(value: unknown): value is ContentTreeType[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        'Name' in item &&
        typeof item.Name === 'string' &&
        (!('ContentList' in item) || item.ContentList == null || Array.isArray(item.ContentList)),
    )
  );
}

function getInfrastructureNames(items: ContentTreeType[]): string[] {
  return items.map((item) => item.Name);
}

function buildInfrastructureMap(listings: AleanListingFilterSource[]): Map<string, number[]> {
  const infrastructureMap = new Map<string, number[]>();

  for (const listing of listings) {
    const rawInfrastructureObjectList = listing.aleanListingData?.InfrastructureObjectList;
    const infrastructureObjectList = isContentTreeTypeArray(rawInfrastructureObjectList)
      ? rawInfrastructureObjectList
      : [];
    const uniqueNames = new Set(getInfrastructureNames(infrastructureObjectList));

    for (const name of uniqueNames) {
      const listingIds = infrastructureMap.get(name) ?? [];
      listingIds.push(listing.id);
      infrastructureMap.set(name, listingIds);
    }
  }

  return infrastructureMap;
}

function buildFoodMap(listings: AleanListingFilterSource[]): Record<string, FoodMapEntry> {
  const foodMap: Record<string, FoodMapEntry> = {};

  for (const listing of listings) {
    const mealList = listing.aleanListingData?.MealList ?? [];
    const uniqueMealsForListing = new Set<string>();

    for (const meal of mealList) {
      const normalizedMeal = {
        System: normalizeMealPart(meal.System),
        Kind: normalizeMealPart(meal.Kind),
      };
      const mealKey = `${normalizedMeal.System ?? 'UNKNOWN_SYSTEM'} || ${normalizedMeal.Kind ?? 'UNKNOWN_KIND'}`;

      if (uniqueMealsForListing.has(mealKey)) {
        continue;
      }

      uniqueMealsForListing.add(mealKey);

      if (!foodMap[mealKey]) {
        foodMap[mealKey] = {
          system: normalizedMeal.System,
          kind: normalizedMeal.Kind,
          listingIds: [],
        };
      }

      foodMap[mealKey].listingIds.push(listing.id);
    }
  }

  return foodMap;
}

function buildAliasLookup(
  filters: FilterItem[],
  aliasesByFilterValue: Record<string, string[]>,
): Map<string, FilterItem> {
  const lookup = new Map<string, FilterItem>();

  for (const filter of filters) {
    const aliases = aliasesByFilterValue[filter.value] ?? [filter.name];

    for (const alias of aliases) {
      lookup.set(normalizeValue(alias), filter);
    }
  }

  return lookup;
}

function resolveFoodValues(entry: FoodMapEntry): string[] {
  const system = normalizeValue(entry.system);
  const kind = normalizeValue(entry.kind);
  const values = new Set<string>();

  for (const [foodValue, aliases] of Object.entries(foodAliasesByFilterValue)) {
    const normalizedAliases = aliases.map((alias) => normalizeValue(alias));

    if (normalizedAliases.some((alias) => system.includes(alias) || kind.includes(alias))) {
      values.add(foodValue);
    }
  }

  return [...values];
}

export class AleanFiltersComposerService {
  async compose(): Promise<AleanFiltersComposerResult> {
    const [listings, infrastructureFilters, foodFilters] = await Promise.all([
      prisma.listing.findMany({
        where: {
          sourceType: 'ALEAN',
        },
        select: {
          id: true,
          aleanListingData: {
            select: {
              InfrastructureObjectList: true,
              MealList: {
                select: {
                  System: true,
                  Kind: true,
                },
              },
            },
          },
        },
      }),
      prisma.infrastructure.findMany({
        select: {
          id: true,
          name: true,
          value: true,
        },
      }),
      prisma.food.findMany({
        select: {
          id: true,
          name: true,
          value: true,
        },
      }),
    ]);

    const listingIds = listings.map((listing) => listing.id);
    const infrastructureResult = this.composeInfrastructureLinks(listings, infrastructureFilters);
    const foodResult = this.composeFoodLinks(listings, foodFilters);

    await prisma.$transaction(async (tx) => {
      await tx.listingInfrastructure.deleteMany({
        where: {
          listingId: {
            in: listingIds,
          },
          infrastructureId: {
            in: infrastructureFilters.map((item) => item.id),
          },
        },
      });

      if (infrastructureResult.linkRows.length > 0) {
        await tx.listingInfrastructure.createMany({
          data: infrastructureResult.linkRows,
        });
      }

      await tx.listingFood.deleteMany({
        where: {
          listingId: {
            in: listingIds,
          },
          foodId: {
            in: foodFilters.map((item) => item.id),
          },
        },
      });

      if (foodResult.linkRows.length > 0) {
        await tx.listingFood.createMany({
          data: foodResult.linkRows,
        });
      }
    });

    return {
      infrastructureLinksCreated: infrastructureResult.linkRows.length,
      foodLinksCreated: foodResult.linkRows.length,
      unmatchedInfrastructureNames: infrastructureResult.unmatchedNames,
      unmatchedFoodEntries: foodResult.unmatchedEntries,
    };
  }

  private composeInfrastructureLinks(listings: AleanListingFilterSource[], filters: FilterItem[]) {
    const infrastructureMap = buildInfrastructureMap(listings);
    const filterLookup = buildAliasLookup(filters, infrastructureAliasesByFilterValue);
    const linkRows: Array<{ listingId: number; infrastructureId: number }> = [];
    const uniqueLinks = new Set<string>();
    const unmatchedNames: string[] = [];

    for (const [sourceName, listingIds] of infrastructureMap.entries()) {
      const matchedInfrastructure = filterLookup.get(normalizeValue(sourceName));

      if (!matchedInfrastructure) {
        unmatchedNames.push(sourceName);
        continue;
      }

      for (const listingId of listingIds) {
        const linkKey = `${listingId}:${matchedInfrastructure.id}`;

        if (uniqueLinks.has(linkKey)) {
          continue;
        }

        uniqueLinks.add(linkKey);
        linkRows.push({
          listingId,
          infrastructureId: matchedInfrastructure.id,
        });
      }
    }

    return {
      linkRows,
      unmatchedNames,
    };
  }

  private composeFoodLinks(listings: AleanListingFilterSource[], filters: FilterItem[]) {
    const foodMap = buildFoodMap(listings);
    const foodByValue = new Map(filters.map((food) => [food.value, food] as const));
    const linkRows: Array<{ listingId: number; foodId: number }> = [];
    const uniqueLinks = new Set<string>();
    const unmatchedEntries: string[] = [];

    for (const [mealKey, entry] of Object.entries(foodMap)) {
      const matchedFoodValues = resolveFoodValues(entry);

      if (matchedFoodValues.length === 0) {
        unmatchedEntries.push(mealKey);
        continue;
      }

      for (const foodValue of matchedFoodValues) {
        const food = foodByValue.get(foodValue);

        if (!food) {
          unmatchedEntries.push(`${mealKey} -> missing Food.value=${foodValue}`);
          continue;
        }

        for (const listingId of entry.listingIds) {
          const linkKey = `${listingId}:${food.id}`;

          if (uniqueLinks.has(linkKey)) {
            continue;
          }

          uniqueLinks.add(linkKey);
          linkRows.push({
            listingId,
            foodId: food.id,
          });
        }
      }
    }

    return {
      linkRows,
      unmatchedEntries,
    };
  }
}

export const aleanFiltersComposer = new AleanFiltersComposerService();
