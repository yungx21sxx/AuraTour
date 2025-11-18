/**
 * Utility functions for listing pages
 */

/**
 * Recursively removes null values and empty arrays from an object
 */
export function cleanObject(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};

  for (const key in obj) {
    const value = obj[key];

    if (value === null) continue;
    if (Array.isArray(value) && value.length === 0) continue;

    result[key] = typeof value === 'object' && !Array.isArray(value) ? cleanObject(value) : value;
  }

  return result;
}

/**
 * Generates SEO description for regular listings
 */
export function generateSeoDescription(listing: any): string {
  if (listing.description) {
    return listing.description;
  }

  const cityName = listing.city?.name || 'Абхазии';
  const baseDescription = `${listing.name} - комфортное жилье в ${cityName}.`;

  const features = [];
  if (listing.maxGuests) {
    features.push(`до ${listing.maxGuests} гостей`);
  }
  if (listing.rooms?.length) {
    features.push(`${listing.rooms.length} комн.`);
  }
  if (listing.amenities?.length) {
    features.push('удобства');
  }

  const featuresText = features.length ? ` ${features.join(', ')}.` : '';

  return `${baseDescription}${featuresText} Бронирование онлайн с гарантией лучшей цены на aura-tour-abkhazia.ru`;
}

/**
 * Formats date for URL query parameters
 */
export function formatDateForQuery(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toISOString().split('T')[0]; // Returns YYYY-MM-DD format
}

/**
 * Validates booking dates
 */
export function validateBookingDates(
  checkIn: string | null,
  checkOut: string | null,
): {
  isValid: boolean;
  error?: string;
} {
  if (!checkIn || !checkOut) {
    return {
      isValid: false,
      error: 'Не указаны даты заезда или выезда',
    };
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (checkInDate < today) {
    return {
      isValid: false,
      error: 'Дата заезда не может быть в прошлом',
    };
  }

  if (checkOutDate <= checkInDate) {
    return {
      isValid: false,
      error: 'Дата выезда должна быть позже даты заезда',
    };
  }

  return { isValid: true };
}

/**
 * Calculates the number of nights between two dates
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const diffTime = checkOutDate.getTime() - checkInDate.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Creates a booking query object with proper types
 */
export function createBookingQuery(params: {
  checkIn: string | null;
  checkOut: string | null;
  adults: number;
  children: number;
  childrenAges: (number | null)[];
}): any {
  return {
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    adults: params.adults,
    children: params.children,
    childrenAges: params.childrenAges.filter((age) => age !== null),
  };
}

/**
 * Generates error message for listing fetch failures
 */
export function getListingErrorMessage(error: any): string {
  if (error?.statusCode === 404) {
    return 'Объект не найден';
  }
  if (error?.statusCode === 403) {
    return 'Нет доступа к объекту';
  }
  if (error?.statusCode >= 500) {
    return 'Ошибка сервера. Попробуйте позже';
  }
  return error?.message || 'Произошла ошибка при загрузке объекта';
}
