import { PrismaClient } from '@prisma/client'
import {readFile, writeFile } from "fs/promises";
import fs from "fs";

const prisma = new PrismaClient()

// Определите новые объекты инфраструктуры, которые хотите создать
const newInfrastructureItems = [
  { name: "Бассейны", value: "pool" },
  { name: "СПА-центр", value: "spa" },
  { name: "Бани и сауны", value: "sauna" },
  { name: "Охраняемая парковка", value: "secure_parking" },
  { name: "Оборудованный пляж", value: "equipped_beach" },
  { name: "Фитнес-зал", value: "gym" },
  // Добавьте новые объекты инфраструктуры здесь
  { name: "Мангальная зона", value: "bbq" },
  { name: "Парковая территория", value: "park" },
  { name: "Массажный кабинет", value: "massage" },
  { name: "Магазины", value: "shop" },
  { name: "Банкомат", value: "bank" },
  // и т.д.
];

// Функция для удаления всех существующих объектов инфраструктуры
async function clearInfrastructure() {
  // Сначала удаляем все связи
  await prisma.listingInfrastructure.deleteMany({});
  // Затем удаляем сами объекты инфраструктуры
  await prisma.infrastructure.deleteMany({});
  
  console.log('Все объекты инфраструктуры и их связи удалены');
}

// Функция для создания новых объектов инфраструктуры
async function createNewInfrastructure() {
  const createdItems = [];
  
  for (const item of newInfrastructureItems) {
    const newItem = await prisma.infrastructure.create({
      data: {
        name: item.name,
        value: item.value
      }
    });
    
    createdItems.push(newItem);
  }
  
  console.log(`Создано ${createdItems.length} новых объектов инфраструктуры`);
  return createdItems;
}

// Функция для привязки инфраструктуры к объектам размещения
async function attachInfrastructureToListings() {
  // Получаем все объекты инфраструктуры
  const infrastructureItems = await prisma.infrastructure.findMany();
  
  // Получаем все объекты размещения
  const listings = await prisma.listing.findMany({
    include: {
      aleanListingData: true
    }
  });
  
  // Создаем карту для быстрого поиска инфраструктуры по имени
  const infrastructureMap = {};
  infrastructureItems.forEach(item => {
    infrastructureMap[item.name.toLowerCase()] = item.id;
  });
  
  // Счетчик созданных связей
  let connectionCount = 0;
  
  // Для каждого объекта размещения
  for (const listing of listings) {
    // Если это объект из Alean, используем данные из InfrastructureObjectList
    if (listing.sourceType === 'ALEAN' && listing.aleanListingData) {
      const infraList = listing.aleanListingData.InfrastructureObjectList;
      
      if (infraList && Array.isArray(infraList)) {
        for (const infra of infraList) {
          // Ищем соответствующий объект инфраструктуры по имени
          const infraName = infra.Name.toLowerCase();
          let matchedInfraId = null;
          
          // Простое сопоставление по ключевым словам
          for (const [name, id] of Object.entries(infrastructureMap)) {
            if (infraName.includes(name) || name.includes(infraName)) {
              matchedInfraId = id;
              break;
            }
          }
          
          if (matchedInfraId) {
            try {
              // Создаем связь между объектом размещения и инфраструктурой
              await prisma.listingInfrastructure.create({
                data: {
                  listingId: listing.id,
                  infrastructureId: matchedInfraId
                }
              });
              connectionCount++;
            } catch (error) {
              // Игнорируем ошибки уникальности (если связь уже существует)
              if (!error.message.includes('Unique constraint')) {
                console.error(`Ошибка при создании связи: ${error.message}`);
              }
            }
          }
        }
      }
    }
    
    // Здесь можно добавить логику для ручного назначения инфраструктуры
    // для объектов типа MANUAL, если у вас есть какие-то правила
  }
  
  console.log(`Создано ${connectionCount} связей между объектами размещения и инфраструктурой`);
}

// Функция для экспорта карты инфраструктуры (как в оригинальном скрипте)
async function exportInfrastructureMap() {
  const listings = await prisma.listing.findMany({
    include: {
      infrastructure: {
        include: {
          infrastructure: true
        }
      }
    }
  });
  
  const infrastructureMap = {};
  
  for (const listing of listings) {
    for (const infraConnection of listing.infrastructure) {
      const infraName = infraConnection.infrastructure.name;
      
      if (!infrastructureMap[infraName]) {
        infrastructureMap[infraName] = [];
      }
      
      infrastructureMap[infraName].push(listing.id);
    }
  }
  
  await writeFile('infrastructure_map.json', JSON.stringify(infrastructureMap, null, 2), 'utf-8');
  console.log('Карта инфраструктуры экспортирована в infrastructure_map.json');
}

// Главная функция для запуска всего процесса
async function manageInfrastructure() {
  try {
    // Удаляем существующую инфраструктуру
    await clearInfrastructure();
    
    // Создаем новую инфраструктуру
    await createNewInfrastructure();
    
    // Привязываем инфраструктуру к объектам размещения
    // await attachInfrastructureToListings();
    
    // Экспортируем карту инфраструктуры
    // await exportInfrastructureMap();
    
    console.log('Процесс управления инфраструктурой завершен успешно');
  } catch (error) {
    console.error('Ошибка при управлении инфраструктурой:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Запускаем процесс
// manageInfrastructure();


/**
 * Функция для привязки инфраструктуры к объектам по slug и списку ID
 * @param infrastructureSlug - значение (value) инфраструктуры
 * @param listingIds - массив ID объектов размещения
 */
async function attachInfrastructureBySlug(infrastructureSlug: string, listingIds: number[]) {
  try {
    // Находим инфраструктуру по slug (value)
    const infrastructure = await prisma.infrastructure.findFirst({
      where: {
        value: infrastructureSlug
      }
    });

    if (!infrastructure) {
      console.error(`Инфраструктура с value="${infrastructureSlug}" не найдена`);
      return;
    }

    console.log(`Найдена инфраструктура: ${infrastructure.name} (ID: ${infrastructure.id})`);
    
    // Счетчик созданных связей
    let connectionCount = 0;
    
    // Для каждого ID объекта создаем связь с инфраструктурой
    for (const listingId of listingIds) {
      try {
        // Проверяем существование объекта
        const listing = await prisma.listing.findUnique({
          where: { id: listingId }
        });
        
        if (!listing) {
          console.warn(`Объект с ID=${listingId} не найден, пропускаем`);
          continue;
        }
        
        // Создаем связь между объектом и инфраструктурой
        await prisma.listingInfrastructure.create({
          data: {
            listingId: listingId,
            infrastructureId: infrastructure.id
          }
        });
        
        connectionCount++;
        console.log(`Инфраструктура "${infrastructure.name}" привязана к объекту ID=${listingId}`);
      } catch (error) {
        // Игнорируем ошибки уникальности (если связь уже существует)
        if (error.message.includes('Unique constraint')) {
          console.log(`Связь между объектом ID=${listingId} и инфраструктурой "${infrastructure.name}" уже существует`);
        } else {
          console.error(`Ошибка при создании связи для объекта ID=${listingId}: ${error.message}`);
        }
      }
    }
    
    console.log(`Создано ${connectionCount} новых связей для инфраструктуры "${infrastructure.name}"`);
  } catch (error) {
    console.error('Ошибка при привязке инфраструктуры:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Пример использования:
// attachInfrastructureBySlug('wifi', [123, 456, 789]);

/**
 * Функция для привязки инфраструктуры к объектам по карте из JSON файла
 * @param infrastructureMapPath - путь к JSON файлу с картой инфраструктуры
 */
async function attachInfrastructureByMap(infrastructureMapPath: string) {
  try {
    // Импортируем модуль fs для чтения файла

    // Проверяем существование файла
    if (!fs.existsSync(infrastructureMapPath)) {
      console.error(`Файл ${infrastructureMapPath} не найден`);
      return;
    }
    
    // Читаем и парсим JSON файл
    const mapData = JSON.parse(await readFile(infrastructureMapPath, 'utf-8'));
    
    // Получаем все объекты инфраструктуры для быстрого поиска по имени
    const infrastructureItems = await prisma.infrastructure.findMany();
    
    // Создаем карту для быстрого поиска инфраструктуры по имени
    const infrastructureMap = {};
    infrastructureItems.forEach(item => {
      infrastructureMap[item.name] = item.id;
    });
    
    // Счетчик созданных связей
    let totalConnectionCount = 0;
    
    // Обрабатываем каждую запись в карте
    for (const [infraName, listingIds] of Object.entries(mapData)) {
      // Проверяем, что listingIds - это массив
      if (!Array.isArray(listingIds)) {
        console.warn(`Неверный формат данных для инфраструктуры "${infraName}": ожидается массив ID`);
        continue;
      }
      
      // Ищем ID инфраструктуры по имени
      const infrastructureId = infrastructureMap[infraName];
      
      if (!infrastructureId) {
        console.warn(`Инфраструктура с именем "${infraName}" не найдена`);
        continue;
      }
      
      console.log(`Обработка инфраструктуры: ${infraName} (ID: ${infrastructureId})`);
      
      // Счетчик созданных связей для текущей инфраструктуры
      let connectionCount = 0;
      
      // Для каждого ID объекта создаем связь с инфраструктурой
      for (const listingId of listingIds) {
        try {
          // Проверяем существование объекта
          const listing = await prisma.listing.findUnique({
            where: { id: listingId }
          });
          
          if (!listing) {
            console.warn(`Объект с ID=${listingId} не найден, пропускаем`);
            continue;
          }
          
          // Создаем связь между объектом и инфраструктурой
          await prisma.listingInfrastructure.create({
            data: {
              listingId: listingId,
              infrastructureId: infrastructureId
            }
          });
          
          connectionCount++;
          console.log(`Инфраструктура "${infraName}" привязана к объекту ID=${listingId}`);
        } catch (error) {
          // Игнорируем ошибки уникальности (если связь уже существует)
          if (error.message.includes('Unique constraint')) {
            console.log(`Связь между объектом ID=${listingId} и инфраструктурой "${infraName}" уже существует`);
          } else {
            console.error(`Ошибка при создании связи для объекта ID=${listingId}: ${error.message}`);
          }
        }
      }
      
      console.log(`Создано ${connectionCount} новых связей для инфраструктуры "${infraName}"`);
      totalConnectionCount += connectionCount;
    }
    
    console.log(`Всего создано ${totalConnectionCount} новых связей на основе карты инфраструктуры`);
  } catch (error) {
    console.error('Ошибка при привязке инфраструктуры по карте:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Пример использования:
// attachInfrastructureByMap('./infrastructure_map.json');


/**
 * Функция для привязки питания к объектам по slug и списку ID
 * @param foodSlug - значение (value) питания
 * @param listingIds - массив ID объектов размещения
 */
async function attachFoodBySlug(foodSlug: string, listingIds: number[]) {
  try {
    // Находим питание по slug (value)
    const food = await prisma.food.findFirst({
      where: {
        value: foodSlug
      }
    });

    if (!food) {
      console.error(`Питание с value="${foodSlug}" не найдено`);
      return;
    }

    console.log(`Найдено питание: ${food.name} (ID: ${food.id})`);
    
    // Счетчик созданных связей
    let connectionCount = 0;
    
    // Для каждого ID объекта создаем связь с питанием
    for (const listingId of listingIds) {
      try {
        // Проверяем существование объекта
        const listing = await prisma.listing.findUnique({
          where: { id: listingId }
        });
        
        if (!listing) {
          console.warn(`Объект с ID=${listingId} не найден, пропускаем`);
          continue;
        }
        
        // Создаем связь между объектом и питанием
        await prisma.listingFood.create({
          data: {
            listingId: listingId,
            foodId: food.id
          }
        });
        
        connectionCount++;
        console.log(`Питание "${food.name}" привязано к объекту ID=${listingId}`);
      } catch (error) {
        // Игнорируем ошибки уникальности (если связь уже существует)
        if (error.message.includes('Unique constraint')) {
          console.log(`Связь между объектом ID=${listingId} и питанием "${food.name}" уже существует`);
        } else {
          console.error(`Ошибка при создании связи для объекта ID=${listingId}: ${error.message}`);
        }
      }
    }
    
    console.log(`Создано ${connectionCount} новых связей для питания "${food.name}"`);
  } catch (error) {
    console.error('Ошибка при привязке питания:', error);
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * Функция для привязки питания к объектам по карте из JSON файла
 * @param foodMapPath - путь к JSON файлу с картой питания
 */
async function attachFoodByMap(foodMapPath: string) {
  try {
    // Импортируем модуль fs для чтения файла
    const fs = require('fs');
    const { readFile } = require('fs/promises');
    
    // Проверяем существование файла
    if (!fs.existsSync(foodMapPath)) {
      console.error(`Файл ${foodMapPath} не найден`);
      return;
    }
    
    // Читаем и парсим JSON файл
    const mapData = JSON.parse(await readFile(foodMapPath, 'utf-8'));
    
    // Получаем все объекты питания для быстрого поиска по имени
    const foodItems = await prisma.food.findMany();
    
    // Создаем карту для быстрого поиска питания по имени
    const foodMap = {};
    foodItems.forEach(item => {
      foodMap[item.name] = item.id;
    });
    
    // Счетчик созданных связей
    let totalConnectionCount = 0;
    
    // Обрабатываем каждую запись в карте
    for (const [foodName, listingIds] of Object.entries(mapData)) {
      // Проверяем, что listingIds - это массив
      if (!Array.isArray(listingIds)) {
        console.warn(`Неверный формат данных для питания "${foodName}": ожидается массив ID`);
        continue;
      }
      
      // Ищем ID питания по имени
      const foodId = foodMap[foodName];
      
      if (!foodId) {
        console.warn(`Питание с именем "${foodName}" не найдено`);
        continue;
      }
      
      console.log(`Обработка питания: ${foodName} (ID: ${foodId})`);
      
      // Счетчик созданных связей для текущего питания
      let connectionCount = 0;
      
      // Для каждого ID объекта создаем связь с питанием
      for (const listingId of listingIds) {
        try {
          // Проверяем существование объекта
          const listing = await prisma.listing.findUnique({
            where: { id: listingId }
          });
          
          if (!listing) {
            console.warn(`Объект с ID=${listingId} не найден, пропускаем`);
            continue;
          }
          
          // Создаем связь между объектом и питанием
          await prisma.listingFood.create({
            data: {
              listingId: listingId,
              foodId: foodId
            }
          });
          
          connectionCount++;
          console.log(`Питание "${foodName}" привязано к объекту ID=${listingId}`);
        } catch (error) {
          // Игнорируем ошибки уникальности (если связь уже существует)
          if (error.message.includes('Unique constraint')) {
            console.log(`Связь между объектом ID=${listingId} и питанием "${foodName}" уже существует`);
          } else {
            console.error(`Ошибка при создании связи для объекта ID=${listingId}: ${error.message}`);
          }
        }
      }
      
      console.log(`Создано ${connectionCount} новых связей для питания "${foodName}"`);
      totalConnectionCount += connectionCount;
    }
    
    console.log(`Всего создано ${totalConnectionCount} новых связей на основе карты питания`);
  } catch (error) {
    console.error('Ошибка при привязке питания по карте:', error);
  } finally {
    await prisma.$disconnect();
  }
}


const listingsIDS = [
  644,
  647,
  652,
  653,
  654,
  661,
  662,
  664,
  667,
  674,
  682,
  683,
  684,
  688,
  690,
  691,
  692,
  693,
  694,
  695,
  696,
  705,
  713,
  717,
  718,
  720,
  721,
  724,
  730,
  732,
  736,
  737,
  742,
  744,
  747,
  755,
  756,
  762,
  763,
  764,
  768,
  770,
  773,
  774,
  775,
  777,
  778,
  781,
  782,
  783,
  785,
  787,
  788,
  789,
  790,
  791,
  794,
  795,
  798,
  802,
  807,
  808,
  813,
  814,
  815,
  819,
  820,
  823,
  825,
  827,
  830,
  831,
  833,
  837,
  841,
  844,
  846,
  853,
  858,
  859,
  862,
  863,
  865,
  871,
  872,
  875,
  878,
  880,
  881,
  889,
  891,
  892,
  894,
  895,
  901,
  902,
  904,
  905,
  911,
  912,
  915,
  916,
  917,
  918,
  920,
  921,
  922,
  931,
  933,
  936,
  937,
  939,
  940,
  944
]


// Пример использования:
attachFoodBySlug('breakfast', listingsIDS);
// attachFoodByMap('./meal_map.json');
