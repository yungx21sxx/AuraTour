import { XMLParser } from 'fast-xml-parser';
import { decode } from 'html-entities';

// Создаем DOMParser для Node.js среды

function stringifyUnknown(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }

  if (value === null || value === undefined) {
    return '';
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function extractFaultMessage(faultNode: unknown): string {
  if (!faultNode) {
    return 'Неизвестная SOAP ошибка';
  }

  if (typeof faultNode === 'string') {
    return faultNode;
  }

  if (typeof faultNode === 'object') {
    const fault = faultNode as Record<string, unknown>;
    const directMessage =
      fault.faultstring ?? fault.faultcode ?? fault.message ?? fault.error ?? fault['#text'];

    if (typeof directMessage === 'string' && directMessage.trim()) {
      return directMessage;
    }

    const detail = fault.detail;
    const detailText = stringifyUnknown(detail);

    if (detailText) {
      return detailText;
    }
  }

  return stringifyUnknown(faultNode) || 'Неизвестная SOAP ошибка';
}

export const XmlUtils = {
  /**
   * Парсит XML в объект JavaScript
   */
  parseXmlToObject(xmlString: string) {
    const outerParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '',
      parseAttributeValue: true,
      trimValues: true,
      alwaysCreateTextNode: true, // Для корректного извлечения текста
    });

    const soapResult = outerParser.parse(xmlString);

    // Извлекаем содержимое тега return с учетом атрибутов
    const returnNode =
      soapResult?.['SOAP-ENV:Envelope']?.['SOAP-ENV:Body']?.['NS1:GetAbodeReservationTableResponse']
        ?.return;

    if (!returnNode) {
      const faultNode = soapResult?.['SOAP-ENV:Envelope']?.['SOAP-ENV:Body']?.['SOAP-ENV:Fault'];
      throw new Error(extractFaultMessage(faultNode));
    }

    // Получаем текст из узла (учет варианта с атрибутами)
    const innerXmlEncoded = typeof returnNode === 'string' ? returnNode : returnNode['#text'] || '';

    const innerXml = decode(innerXmlEncoded);

    const innerParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '',
      isArray: (tagName) =>
        [
          'Offer',
          'Visit',
          'Service',
          'ActionType',
          'RoomCategory',
          'Hotel',
          'Tour',
          'HotelOption',
          'RoomPlacing',
          'Packet',
          'TouristType',
          'Actions',
        ].includes(tagName),
    });

    const parsedXML = innerParser.parse(innerXml);

    return parsedXML;
  },
};
