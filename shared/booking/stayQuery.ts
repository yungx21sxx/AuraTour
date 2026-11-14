// Единый разбор дат и гостей для страницы объекта и обоих чекаутов.
// Календарный день хранится локально: yyyy-MM-dd, без сдвига через UTC.

export interface Stay {
  checkIn: Date | null;
  checkOut: Date | null;
  adults: number;
  children: number;
  childrenAges: number[];
}

export interface StayQuerySource {
  checkIn?: unknown;
  checkOut?: unknown;
  adults?: unknown;
  children?: unknown;
  childrenAges?: unknown;
}

function firstQueryValue(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    return firstQueryValue(value[0]);
  }

  if (value == null || value === '') {
    return undefined;
  }

  return String(value);
}

function queryList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => queryList(item));
  }

  if (value == null || value === '') {
    return [];
  }

  return [String(value)];
}

export function parseLocalDate(value: unknown): Date | null {
  const rawValue = firstQueryValue(value);
  if (!rawValue) {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawValue);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// adults <= 0 становится 2. children всегда равен числу возрастов.
export function parseStayQuery(query: StayQuerySource): Stay {
  const adultsRaw = Number(firstQueryValue(query.adults) ?? '2');
  const childrenAges = queryList(query.childrenAges)
    .map((age) => Number(age))
    .filter((age) => Number.isFinite(age));

  return {
    checkIn: parseLocalDate(query.checkIn),
    checkOut: parseLocalDate(query.checkOut),
    adults: Number.isFinite(adultsRaw) && adultsRaw > 0 ? adultsRaw : 2,
    children: childrenAges.length,
    childrenAges,
  };
}

export function formatStayQuery(stay: Stay) {
  const result: Record<string, string | number | number[]> = {
    adults: stay.adults,
    children: stay.children,
    childrenAges: stay.childrenAges,
  };

  if (stay.checkIn) {
    result.checkIn = formatLocalDate(stay.checkIn);
  }

  if (stay.checkOut) {
    result.checkOut = formatLocalDate(stay.checkOut);
  }

  return result;
}
