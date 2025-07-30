import type { LocationQuery } from "vue-router";
import type { IQueryBooking } from "~/modules/Booking/types/query.types";
import { format } from "date-fns";

export function useBookingQueryUtils() {
    function getDefaultDates(): { today: Date; dayAfterTomorrow: Date } {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dayAfterTomorrow = new Date(today);
        dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 4);

        return { today, dayAfterTomorrow };
    }

    function beautifyDate(dateInput: Date | null): string {
        if (!dateInput) return '';
        
        const date = new Date(dateInput);
        if (isNaN(date.getTime())) return '';
        
        const now = new Date();
        const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
            month: 'short',
            day: 'numeric',
            year: now.getFullYear() === date.getFullYear() ? undefined : 'numeric',
        });
        return dateFormatter.format(date).replace('.', '');
    }

    function getDaysWord(days: number): string {
        if (days % 10 === 1 && days % 100 !== 11) {
            return 'день';
        } else if (days % 10 >= 2 && days % 10 <= 4 && (days % 100 < 10 || days % 100 >= 20)) {
            return 'дня';
        } else {
            return 'дней';
        }
    }

    function calculateDaysBetweenDates(startDate: Date | null, endDate: Date | null): string {
        if (!startDate || !endDate) return '';
        
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return '';
        
        const oneDay = 24 * 60 * 60 * 1000;
        const differenceInTime = end.getTime() - start.getTime();
        const days = Math.round(differenceInTime / oneDay);
        return `${days} ${getDaysWord(days)}`;
    }

    function describePeopleGroup(adults: number, children: number): string {
        function pluralize(n: number, forms: [string, string, string]): string {
            if (n % 10 === 1 && n % 100 !== 11) {
                return forms[0];
            } else if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) {
                return forms[1];
            } else {
                return forms[2];
            }
        }

        const adultsStr = `${adults} ${pluralize(adults, ['взрослый', 'взрослых', 'взрослых'])}`;
        const childrenStr = children > 0 ? `, ${children} ${pluralize(children, ['ребенок', 'ребенка', 'детей'])}` : '';

        return `${adultsStr}${childrenStr}`;
    }

    function parseBookingRouteQuery(query: LocationQuery): IQueryBooking {
        const adults = parseInt(query.adults?.toString() || '2');
        const children = parseInt(query.children?.toString() || '0');
        const childrenAges = query.children_ages ? 
            (Array.isArray(query.children_ages) ? query.children_ages : [query.children_ages])
                .map(age => parseInt(age?.toString() || '0'))
                .filter(age => !isNaN(age)) : [];
        
        const parseDate = (dateString: string | undefined): Date | null => {
            if (!dateString) return null;
            const date = new Date(dateString);
            return isNaN(date.getTime()) ? null : date;
        };
        
        return {
            adults: isNaN(adults) ? 2 : adults,
            checkIn: parseDate(query.checkIn?.toString()),
            checkOut: parseDate(query.checkOut?.toString()),
            children: isNaN(children) ? 0 : children,
            childrenAges
        };
    }

    function formatBookingQueryForUrl(
        checkIn: Date | null,
        checkOut: Date | null,
        adults: number,
        children: number,
        childrenAges: number[]
    ) {
        const formatDate = (date: Date | null): string | null => {
            if (!date) return null;
            const dateObj = new Date(date);
            if (isNaN(dateObj.getTime())) return null;
            return format(dateObj, 'yyyy-MM-dd');
        };

        const result: Record<string, any> = {
            adults,
            children,
            childrenAges,
        };

        const formattedCheckIn = formatDate(checkIn);
        const formattedCheckOut = formatDate(checkOut);

        if (formattedCheckIn) result.checkIn = formattedCheckIn;
        if (formattedCheckOut) result.checkOut = formattedCheckOut;

        return result;
    }

    function buildSearchPath(citySlug: string | null, typeSlug: string | null, firstLoad = false): string {
        if (firstLoad) {
            if (citySlug && typeSlug) {
                return `/search/city/${citySlug}/${typeSlug}`;
            } else if (citySlug) {
                return `/search/city/${citySlug}`;
            } else if (typeSlug) {
                return `/search/type/${typeSlug}`;
            } else {
                return `/search`;
            }
        } else {
            if (citySlug) {
                return `/search/city/${citySlug}`;
            } else {
                return `/search`;
            }
        }
    }

    return {
        getDefaultDates,
        beautifyDate,
        getDaysWord,
        calculateDaysBetweenDates,
        describePeopleGroup,
        parseBookingRouteQuery,
        formatBookingQueryForUrl,
        buildSearchPath,
    };
};