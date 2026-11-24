import { XMLParser } from 'fast-xml-parser';
import { decode } from 'html-entities';

export interface TourPackageRoom {
  roomCategoryId: string | null;
  roomCategoryCid: string | null;
  roomTypeName: string | null;
  name: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  if (value === undefined || value === null) {
    return [];
  }

  return [value];
}

function asText(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

function findResponse(body: Record<string, unknown>) {
  const named = body['NS1:GetTourPackageReservationTableResponse'];

  if (isRecord(named)) {
    return named;
  }

  for (const [key, value] of Object.entries(body)) {
    if (key.endsWith('GetTourPackageReservationTableResponse') && isRecord(value)) {
      return value;
    }
  }

  return null;
}

function faultMessage(body: Record<string, unknown>) {
  const fault = body['SOAP-ENV:Fault'];

  if (!isRecord(fault)) {
    return null;
  }

  return asText(fault.faultstring) ?? asText(fault.faultcode) ?? 'SOAP Fault';
}

function tableFromReturn(returnNode: unknown): Record<string, unknown> | null {
  if (typeof returnNode === 'string') {
    return parseTable(decode(returnNode));
  }

  if (!isRecord(returnNode)) {
    return null;
  }

  if (isRecord(returnNode.TourPackageTable)) {
    return returnNode.TourPackageTable;
  }

  const text = asText(returnNode['#text']);

  if (text) {
    return parseTable(decode(text));
  }

  return null;
}

function parseTable(xml: string) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    trimValues: true,
  });
  const parsed = parser.parse(xml) as unknown;

  if (!isRecord(parsed)) {
    return null;
  }

  const table = parsed.TourPackageTable ?? parsed['ns:TourPackageTable'];

  return isRecord(table) ? table : null;
}

/** Полная таблица пакета из SOAP GetTourPackageReservationTable. Карточку из неё собирает toTourCard. */
export function parseTourPackageTable(soapXml: string): Record<string, unknown> {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    trimValues: true,
  });
  const doc = parser.parse(soapXml) as unknown;
  const envelope = isRecord(doc) ? doc['SOAP-ENV:Envelope'] : null;
  const body = isRecord(envelope) ? envelope['SOAP-ENV:Body'] : null;

  if (!isRecord(body)) {
    throw new Error('В SOAP-ответе нет Body');
  }

  const fault = faultMessage(body);

  if (fault) {
    throw new Error(fault);
  }

  const response = findResponse(body);

  if (!response) {
    throw new Error('GetTourPackageReservationTableResponse не найден');
  }

  const table = tableFromReturn(response.return);

  if (!table) {
    throw new Error('TourPackageTable не найден в ответе');
  }

  return table;
}

/** Достаёт из SOAP GetTourPackageReservationTable только категории номеров и их CID. Для полной карточки используйте toTourCard. */
export function parseTourPackageRooms(soapXml: string): TourPackageRoom[] {
  const table = parseTourPackageTable(soapXml);
  const list = isRecord(table.RoomCategoryList) ? table.RoomCategoryList.RoomCategory : undefined;

  return asArray(list).flatMap((item) => {
    if (!isRecord(item)) {
      return [];
    }

    return [
      {
        roomCategoryId: asText(item.RoomCategoryID),
        roomCategoryCid: asText(item.CID),
        roomTypeName: asText(item.RoomTypeName),
        name: asText(item.Name),
      },
    ];
  });
}
