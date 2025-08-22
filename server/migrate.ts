import { PrismaClient } from '@prisma/client'
import { subDays, differenceInDays } from 'date-fns'
import fs from "fs";
import {readFile, writeFile} from "fs/promises";
import Fuse from "fuse.js";

const prisma = new PrismaClient()


async function migrate() {
    await prisma.listing.updateMany({
        where: {
            createdAt: {
                gte: new Date('2025-04-02'),
            },
        },
        data: {
            freshnessOverrideStart: new Date('2025-04-02T00:00:00.000Z'),
        },
    });
}

function calculateFreshnessBonus(
    createdAt: Date,
    minPrice: number,
    type: 'ALEAN' | 'MANUAL'
): number {
    const now = new Date()
    const daysOld = Math.abs(differenceInDays(now, createdAt))

    if (daysOld > 60) return 0

    if (type !== 'ALEAN') {
        return Math.round(1500 * Math.pow(0.95, daysOld))
    }

    // Приведение minPrice к диапазону 800–1300
    // minPrice от 2000 до 10000
    if (minPrice < 2300) return 700

    const min = 2300
    const max = 20000

    // нормализация от 0 до 1: дешёвые ближе к 0, дорогие ближе к 1
    const t = Math.min(1, Math.max(0, (minPrice - min) / (max - min)))

    // обратное масштабирование рейтинга
    const rating = 1200 - t * (1200 - 700)

    return Math.round(rating)
}

async function updateListingScores() {
    const listings = await prisma.listing.findMany({
        include: {
            statistics: true,
            _count: {
                select: {
                    bookings: true,
                    reviews: true
                }
            }
        }
    })

    for (const listing of listings) {

        const freshnessBonus = calculateFreshnessBonus(listing.createdAt, listing.minPrice || 0, listing.sourceType)

        let totalViews = 0
        let totalBookings = 0

        for (const stat of listing.statistics) {
            totalViews += stat.views
            totalBookings += stat.submits
        }

        const score = freshnessBonus + (listing._count.bookings * 200) + (totalViews);

        await prisma.listing.update({
            where: { id: listing.id },
            data: { score },
        })
    }

    console.log('Все рейтинги успешно обновлены!')
}



// migrate()

function toMoscowDateStringFromTimestamp(timestampStr: string): string {
    const timestamp = Number(timestampStr);
    const date = new Date(timestamp);

    // Переводим в московское время
    const utc = date.getTime() + date.getTimezoneOffset() * 60 * 1000;
    const moscowTime = new Date(utc + 3 * 60 * 60 * 1000);

    // Возвращаем только дату в формате YYYY-MM-DD
    return moscowTime.toISOString().split("T")[0];
}

function toMoscowDateString(date: Date): Date {
    // Москва UTC+3
    const utc = date.getTime() + date.getTimezoneOffset() * 60 * 1000;
    const moscow = new Date(utc + 3 * 60 * 60 * 1000);

    const year = moscow.getFullYear();
    const month = String(moscow.getMonth() + 1).padStart(2, '0');
    const day = String(moscow.getDate()).padStart(2, '0');

    return new Date(`${year}-${month}-${day}`);
}

// console.log(toMoscowDateString(new Date('2025-06-22T21:00:00.000Z')));
// console.log(new Date('2025-06-23T00:00:00.000Z').toLocaleDateString('ru-RU'))

async function migrateDates() {
    const bookings = await prisma.booking.findMany({
        orderBy: {
            id: 'desc'
        }
    });

    // fs.writeFileSync('bookings.json', JSON.stringify(bookings, null, 2), 'utf-8');
    for (const booking of bookings) {
        await prisma.booking.update({
            where: {
                id: booking.id
            },
            data: {
                checkIn: toMoscowDateString(new Date(booking.checkIn)),
                checkOut: toMoscowDateString(new Date(booking.checkOut))
            }
        })
    }
}

// migrateDates()

async function loadAllInfrastructure() {
    const listings = await prisma.listing.findMany({
      include: {
        aleanListingData: {
          include: {
            MealList: true,
            RoomCategoryList: {
              include: { pricePeriods: true },
            },
          },
        },
        manualListingData: {
          include: {
            rooms: {
              include: { pricePeriods: true },
            },
          },
        },
      },
    });
  
    const infrastructureMap: Record<string, number[]> = {};
    const mealKindMap: Record<string, number[]> = {};
    const mealSystemMap: Record<string, number[]> = {};
  
    for (const listing of listings) {
      const infraList = listing?.aleanListingData?.InfrastructureObjectList;
      if (infraList) {
        for (const infra of infraList) {
            if (infra)
          if (!infrastructureMap[infra.Name]) {
            infrastructureMap[infra.Name] = [];
          }
          infrastructureMap[infra.Name].push(listing.id);
        }
      }
  
      const mealList = listing?.aleanListingData?.MealList;
      if (mealList) {
        for (const meal of mealList) {
          const kind = meal.Kind ?? 'UNKNOWN';
          const system = meal.System ?? 'UNKNOWN';
  
          if (!mealKindMap[kind]) {
            mealKindMap[kind] = [];
          }
          mealKindMap[kind].push(listing.id);
  
          if (!mealSystemMap[system]) {
            mealSystemMap[system] = [];
          }
          mealSystemMap[system].push(listing.id);
        }
      }
    }
  
    await writeFile('infrastructure_map.json', JSON.stringify(infrastructureMap, null, 2), 'utf-8');
    console.log('Инфраструктура успешно сохранена в infrastructure_map.json');
  
    await writeFile('meal_kind_map.json', JSON.stringify(mealKindMap, null, 2), 'utf-8');
    console.log('Список блюд по типу (Kind) успешно сохранён в meal_kind_map.json');
  
    await writeFile('meal_system_map.json', JSON.stringify(mealSystemMap, null, 2), 'utf-8');
    console.log('Список блюд по системе (System) успешно сохранён в meal_system_map.json');
  }



// Функция для поиска дубликатов объектов по названию с помощью Fuse.js
async function findDuplicateListings() {
  // Получаем все объекты из базы данных с необходимыми полями
  const listings = await prisma.listing.findMany({
    select: {
      id: true,
      title: true,
      sourceType: true,
      aleanListingData: {
        select: {
          CID: true
        }
      }
    }
  });

  // Разделяем объекты на Alean и Manual
  const aleanListings = listings.filter(listing => listing.sourceType === 'ALEAN');
  const manualListings = listings.filter(listing => listing.sourceType === 'MANUAL');

  // Настраиваем параметры для нечеткого поиска
  const options = {
    keys: ['title'],
    threshold: 0.5,
    includeScore: true,
    isCaseSensitive: false,
    ignoreLocation: true,
    minMatchCharLength: 5
  };

  // Создаем экземпляр Fuse для поиска по Manual объектам
  const fuse = new Fuse(manualListings, options);

  // Массив для хранения найденных дубликатов
  const duplicates = [];

  // Для каждого Alean объекта ищем похожие Manual объекты
  for (const aleanListing of aleanListings) {
    // Ищем похожие названия среди Manual объектов
    const results = fuse.search(aleanListing.title);

    // Берем только до трех наиболее похожих объектов
    const similarManualListings = results
      .filter(result => result.score < 0.4) // Фильтрация по score
      .slice(0, 3) // Берем только первые 3 результата
      .map(result => ({
        id: result.item.id,
        title: result.item.title,
        score: result.score,
        url: `https://aura-tour-abkhazia.ru/listing/${result.item.id}`
      }));

    // Если найдены похожие объекты, добавляем их в список дубликатов
    if (similarManualListings.length > 0) {
      duplicates.push({
        alean: {
          id: aleanListing.id,
          title: aleanListing.title,
          CID: aleanListing.aleanListingData?.CID,
          url: `https://aura-tour-abkhazia.ru/hotel/${aleanListing.aleanListingData?.CID}`
        },
        manualDuplicates: similarManualListings
      });
    }
  }

  // Выводим результаты
  console.log('Найдено возможных дубликатов:', duplicates.length);

  // Записываем результаты в JSON файл
  await writeFile('duplicate_listings.json', JSON.stringify(duplicates, null, 2), 'utf-8');
  console.log('Результаты сохранены в файл duplicate_listings.json');

  // Выводим информацию в консоль для наглядности
  duplicates.forEach(dup => {
    console.log('Alean объект:', dup.alean.title);
    console.log(`URL: ${dup.alean.url}`);
    console.log('Похожие Manual объекты:');
    dup.manualDuplicates.forEach(d => {
      console.log(`- ${d.title} (score: ${d.score.toFixed(3)})`);
      console.log(`  URL: ${d.url}`);
    });
  });

  return duplicates;
}

// Функция для вывода SEO страниц, отсортированных по количеству бронирований
async function getSeoPagesByBookingsCount() {
    const seoPages = await prisma.seoPage.findMany({
        include: {
            city: true,
            ListingType: true
        },
    })

// Получаем статистику по бронированиям для каждой SEO страницы
    const seoPageStats = [];

    for (const seoPage of seoPages) {
        let totalBookings = 0;
        let relatedListings = [];

        // Определяем критерии поиска связанных объектов
        const whereCondition: any = {};

        if (seoPage.cityId && seoPage.listingTypeId) {
            // SEO страница для конкретного города и типа жилья
            whereCondition.cityId = seoPage.cityId;
            whereCondition.typeId = seoPage.listingTypeId;
        } else if (seoPage.cityId && !seoPage.listingTypeId) {
            // SEO страница только для города (все типы жилья)
            whereCondition.cityId = seoPage.cityId;
        } else if (!seoPage.cityId && seoPage.listingTypeId) {
            // SEO страница только для типа жилья (все города)
            whereCondition.typeId = seoPage.listingTypeId;
        }

        // Получаем связанные объекты с подсчетом бронирований
        relatedListings = await prisma.listing.findMany({
            where: whereCondition,
            include: {
                _count: {
                    select: {
                        bookings: true
                    }
                }
            }
        });

        // Подсчитываем общее количество бронирований
        totalBookings = relatedListings.reduce((sum, listing) => {
            return sum + listing._count.bookings;
        }, 0);

        // Формируем объект с информацией о SEO странице
        const seoPageInfo = {
            id: seoPage.id,
            title: seoPage.title,
            path: seoPage.path,
            description: seoPage.description,
            url: `https://aura-tour-abkhazia.ru${seoPage.path}`,
            city: seoPage.city?.name || 'Все города',
            listingType: seoPage.ListingType?.name || 'Все типы',
            totalBookings: totalBookings,
            relatedListingsCount: relatedListings.length,
            priority: seoPage.priority,
            isIndexable: seoPage.isIndexable
        };

        seoPageStats.push(seoPageInfo);
    }

// Сортируем по количеству бронирований (по убыванию)
    seoPageStats.sort((a, b) => b.totalBookings - a.totalBookings);

// Записываем результат в JSON файл
    fs.writeFileSync('seo-pages-with-bookings.json', JSON.stringify(seoPageStats, null, 2), 'utf-8');
    console.log('✅ SEO страницы с статистикой бронирований сохранены в seo-pages-with-bookings.json');

// Также записываем упрощенную версию для использования в компоненте
    const simplifiedSeoPages = seoPageStats.slice(0, 10).map(page => ({
        title: page.title,
        path: page.path,
        totalBookings: page.totalBookings
    }));

    fs.writeFileSync('seo-pages-simplified.json', JSON.stringify(simplifiedSeoPages, null, 2), 'utf-8');
    console.log('✅ Упрощенный список топ-10 SEO страниц сохранен в seo-pages-simplified.json');
    fs.writeFileSync('seo.json', JSON.stringify(
        seoPages.map(page => ({
            path: page.path,
            title: page.title,
        }))
    ))

}

getSeoPagesByBookingsCount();


// Интерфейсы для типизации данных
interface City {
    name: string;
    slug: string;
    path: string;
    listingCount: number;
    types: Type[];
}

interface Type {
    name: string;
    listingCount: number;
    slug: string;
    path: string;
}

type SeoPages = City[];

// Функция для генерации SEO страниц с городами и типами жилья
async function generateCitiesWithTypesJson() {
    try {
        // Получаем все города с количеством объектов
        const citiesWithCounts = await prisma.city.findMany({
            include: {
                _count: {
                    select: {
                        listings: true
                    }
                }
            },
            orderBy: {
                listings: {
                    _count: 'desc'
                }
            }
        });

        // Получаем все типы жилья
        const listingTypes = await prisma.listingType.findMany();

        const seoPages: SeoPages = [];

        // Обрабатываем каждый город
        for (const city of citiesWithCounts) {
            // Получаем типы жилья для конкретного города с количеством объектов
            const typesInCity = [];

            for (const listingType of listingTypes) {
                const countInCity = await prisma.listing.count({
                    where: {
                        cityId: city.id,
                        typeId: listingType.id
                    }
                });

                if (countInCity > 0) {
                    typesInCity.push({
                        name: listingType.name,
                        listingCount: countInCity,
                        slug: listingType.value, // поле value в БД используется как slug
                        path: `/search/city/${city.slug}/${listingType.value}`
                    });
                }
            }

            // Сортируем типы по количеству объектов (по убыванию)
            typesInCity.sort((a, b) => b.listingCount - a.listingCount);

            // Добавляем город в результат только если в нем есть объекты
            if (city._count.listings > 0) {
                seoPages.push({
                    name: city.name,
                    slug: city.slug,
                    path: `/search/city/${city.slug}`,
                    listingCount: city._count.listings,
                    types: typesInCity
                });
            }
        }

        // Записываем результат в JSON файл
        await writeFile('cities-with-types.json', JSON.stringify(seoPages, null, 2), 'utf-8');
        console.log('✅ Города с типами жилья сохранены в cities-with-types.json');

        // Выводим краткую статистику
        console.log(`📊 Статистика:`);
        console.log(`   Всего городов с объектами: ${seoPages.length}`);
        
        const totalTypes = seoPages.reduce((sum, city) => sum + city.types.length, 0);
        console.log(`   Всего комбинаций город-тип: ${totalTypes}`);
        
        // Топ-5 городов по количеству объектов
        console.log(`\n🏆 Топ-5 городов по количеству объектов:`);
        seoPages.slice(0, 5).forEach((city, index) => {
            console.log(`   ${index + 1}. ${city.name}: ${city.listingCount} объектов, ${city.types.length} типов жилья`);
        });

        return seoPages;

    } catch (error) {
        console.error('❌ Ошибка при генерации данных о городах и типах:', error);
        throw error;
    }
}


// generateCitiesWithTypesJson();


