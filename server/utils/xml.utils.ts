import { XMLParser } from 'fast-xml-parser';
import { decode } from 'html-entities';
import fs from 'fs';

// Создаем DOMParser для Node.js среды

/**
 * Класс для работы с XML
 */
export class XmlUtils {
  /**
   * Извлекает информацию об ошибке из XML-ответа
   */

  /**
   * Парсит XML в объект JavaScript
   */
  static parseXmlToObject(xmlString: string) {
    const outerParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '',
      parseNodeValue: true,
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
      throw new Error(soapResult?.['SOAP-ENV:Envelope']?.['SOAP-ENV:Body']?.['SOAP-ENV:Fault']);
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
  }
}
