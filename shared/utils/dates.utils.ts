export function calculateNights(checkIn: string, checkOut: string): number {

    const checkInDate = new Date(checkIn);
    checkInDate.setHours(0, 0, 0, 0);

    const checkOutDate = new Date(checkOut);
    checkOutDate.setHours(0, 0, 0, 0);
    // Убедимся, что даты валидные
    if (checkInDate >= checkOutDate) {
        throw new Error('Дата заезда должна быть меньше даты выезда');
    }

    // Округляем даты до полуночи, чтобы избежать учета времени


    // Разница в миллисекундах между датами
    const timeDifference = checkOutDate.getTime() - checkInDate.getTime();

    // Переводим миллисекунды в дни (1000 мс * 60 секунд * 60 минут * 24 часа)
    const nights = timeDifference / (1000 * 60 * 60 * 24);

    return nights;
}