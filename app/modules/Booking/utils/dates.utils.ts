export function beautifyDate(dateInput: Date): string {
    const date = new Date(dateInput);
    const now = new Date();
    const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
        month: 'short',
        day: 'numeric',
        year: now.getFullYear() === date.getFullYear() ? undefined : 'numeric',
    });
    return dateFormatter.format(date).replace('.', '');
}

export function getDaysWord(days: number): string {
    if (days % 10 === 1 && days % 100 !== 11) {
        return 'день';
    } else if (days % 10 >= 2 && days % 10 <= 4 && (days % 100 < 10 || days % 100 >= 20)) {
        return 'дня';
    } else {
        return 'дней';
    }
}


export function calculateDaysBetweenDates(startDate: Date, endDate: Date): string {
    const oneDay = 24 * 60 * 60 * 1000; // Количество миллисекунд в одном дне
    const differenceInTime = endDate.getTime() - startDate.getTime();
    const days =  Math.round(differenceInTime / oneDay);
    return `${days} ${getDaysWord(days)}`
}