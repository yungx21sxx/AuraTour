import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * Функция для группировки периодов цен по пересекающимся датам
 * и выбора максимальной цены из каждой группы
 */
function getMaxPricesFromOverlappingPeriods(pricePeriods: any[]): number[] {
    if (pricePeriods.length === 0) return []
    
    // Создаем карту для группировки периодов по датам
    const dateGroups = new Map<string, number[]>()
    
    for (const period of pricePeriods) {
        const dateKey = `${period.startDate.toISOString()}-${period.endDate.toISOString()}`
        
        if (!dateGroups.has(dateKey)) {
            dateGroups.set(dateKey, [])
        }
        
        dateGroups.get(dateKey)!.push(period.price)
    }
    
    // Из каждой группы берем максимальную цену
    const maxPrices: number[] = []
    for (const [dateKey, prices] of dateGroups) {
        const maxPrice = Math.max(...prices)
        maxPrices.push(maxPrice)
        
        // Логируем если было несколько цен для одного периода
        if (prices.length > 1) {
            console.log(`Период ${dateKey}: найдено ${prices.length} цен [${prices.join(', ')}], выбрана максимальная: ${maxPrice}`)
        }
    }
    
    return maxPrices
}

/**
 * Функция для поиска минимальной цены среди всех номеров
 * с учетом группировки пересекающихся периодов
 */
function findMinPriceFromRooms(roomCategories: any[]): number | null {
    const allValidPrices: number[] = []
    
    for (const roomCategory of roomCategories) {
        // Для каждого номера группируем периоды и берем максимальные цены
        const maxPricesForRoom = getMaxPricesFromOverlappingPeriods(roomCategory.pricePeriods)
        
        if (maxPricesForRoom.length > 0) {
            // Из максимальных цен этого номера берем минимальную
            const minPriceForRoom = Math.min(...maxPricesForRoom)
            allValidPrices.push(minPriceForRoom)
            
            console.log(`Номер "${roomCategory.RoomCategoryName || roomCategory.RoomCategoryShortName}": мин. цена ${minPriceForRoom} из ${maxPricesForRoom.length} периодов`)
        }
    }
    
    if (allValidPrices.length === 0) {
        return null
    }
    
    // Возвращаем минимальную цену среди всех номеров
    return Math.min(...allValidPrices)
}

/**
 * Скрипт для обновления minPrice у объектов Alean
 * Берет минимальную цену из всех периодов цен всех номеров объекта
 */
async function updateAleanMinPrices() {
    try {
        console.log('Начинаем обновление minPrice для объектов Alean...')
        
        // Получаем все объекты с sourceType ALEAN
        const aleanListings = await prisma.listing.findMany({
            where: {
                sourceType: 'ALEAN'
            },
            include: {
                aleanListingData: {
                    include: {
                        RoomCategoryList: {
                            include: {
                                pricePeriods: true
                            }
                        }
                    }
                }
            }
        })

        console.log(`Найдено ${aleanListings.length} объектов Alean для обновления`)

        let updatedCount = 0
        let skippedCount = 0

        for (const listing of aleanListings) {
            if (!listing.aleanListingData) {
                console.log(`Пропускаем объект ${listing.id}: нет данных AleanListingData`)
                skippedCount++
                continue
            }

            // Собираем все цены из всех номеров и их периодов
            const allPrices: number[] = []

            for (const roomCategory of listing.aleanListingData.RoomCategoryList) {
                for (const pricePeriod of roomCategory.pricePeriods) {
                    allPrices.push(pricePeriod.price)
                }
            }

            // Если нет периодов цен, пропускаем объект
            if (allPrices.length === 0) {
                console.log(`Пропускаем объект ${listing.id}: нет периодов цен`)
                skippedCount++
                continue
            }

            // Находим минимальную цену с учетом группировки пересекающихся периодов
            const minPrice = findMinPriceFromRooms(listing.aleanListingData.RoomCategoryList)

            // Если не удалось найти валидную цену, пропускаем объект
            if (minPrice === null) {
                console.log(`Пропускаем объект ${listing.id}: не удалось определить минимальную цену`)
                skippedCount++
                continue
            }

            // Обновляем minPrice в объекте Listing
            await prisma.listing.update({
                where: {
                    id: listing.id
                },
                data: {
                    minPrice: minPrice
                }
            })

            console.log(`Обновлен объект ${listing.id}: minPrice = ${minPrice} (из ${allPrices.length} цен)`)
            updatedCount++
        }

        console.log(`\nОбновление завершено:`)
        console.log(`- Обновлено объектов: ${updatedCount}`)
        console.log(`- Пропущено объектов: ${skippedCount}`)
        console.log(`- Всего обработано: ${aleanListings.length}`)

    } catch (error) {
        console.error('Ошибка при обновлении minPrice:', error)
    } finally {
        await prisma.$disconnect()
    }
}

// Запускаем скрипт
updateAleanMinPrices()