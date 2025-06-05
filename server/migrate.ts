import { PrismaClient } from '@prisma/client'
import { subDays, differenceInDays } from 'date-fns'
import fs from "fs";
import {writeFile} from "fs/promises";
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

function calculateFreshnessBonus(createdAt: Date): number {
    const now = new Date('2025-04-03T00:00:00.000Z')
    const daysOld = differenceInDays(now, createdAt)
    if (daysOld > 14) return 0
    return Math.round(1000 * Math.pow(0.95, daysOld))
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
        const freshnessBonus = calculateFreshnessBonus(listing.freshnessOverrideStart ?? listing.createdAt)

        let totalViews = 0
        let totalBookings = 0

        for (const stat of listing.statistics) {
            totalViews += stat.views
            totalBookings += stat.submits
        }

        const score = freshnessBonus + (listing._count.bookings * 100) + (listing._count.reviews * 60) + (totalViews * 0.5);

        await prisma.listing.update({
            where: { id: listing.id },
            data: { score },
        })
    }

    console.log('Все рейтинги успешно обновлены!')
}

// updateListingScores()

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



// await findDuplicateListings();

// Запуск функции поиска дубликатов
// loadAllInfrastructure().catch(console.error);

// const listingWithPool = await prisma.listing.findMany({
//     where: {
//        infrastructure: {
//             some: {
//                 infrastructure: {
//                     id: 7
//                 }
//             }
//        }
//     }
// })
//
// await writeFile('listing_with_beach.json', JSON.stringify(
//     listingWithPool.map(l => l.id),
//     null, 2), 'utf-8');
//


const aleanListings = await prisma.listing.findMany({
    where: {
        sourceType: 'ALEAN'
    },
    include: {
        aleanListingData: {
            include: {
                DistanceList : true
            }
        },
    }
});

for (const listing of aleanListings) {
    if (!listing.aleanListingData && !listing.aleanListingData?.DistanceList) {
        console.log(`Listing ${listing.id} has no DistanceList`);
        continue;
    }
    await prisma.listingAmenity.createMany({
        data: [
            {
                listingId: listing.id,
                amenityId: 1
            },
            {
                listingId: listing.id,
                amenityId: 2
            },
            {
                listingId: listing.id,
                amenityId: 3
            },
            {
                listingId: listing.id,
                amenityId: 4
            },
            {
                listingId: listing.id,
                amenityId: 5
            },
        ]
    })
    const seaItem = listing.aleanListingData.DistanceList.find(i => i.Name.toLowerCase().includes('мор'));
    if (!seaItem) {
        console.log(`Listing ${listing.id} has no sea item`);
        continue;
    }
    await prisma.listing.update({
        where: {
            id: listing.id
        },
        data: {
            seaDistance: parseInt(seaItem.Distance)
        }
    });


}

