import { XMLParser } from 'fast-xml-parser';
import { XmlUtils } from '~~/server/utils/xml.utils';
import type { ReservationAbodeTable, ReservationParams } from '~~/shared/types/server/alean.soap';

export class AleanService {
  private readonly authEndpoint = 'https://ksb3.alean.ru/webservice/ewebsvc.dll/soap/IewsServer';
  private readonly apiEndpoint = 'https://ksb3.alean.ru/webservice/ewebsvc.dll/soap/';
  private readonly ReservationMethod = 'ItwsReservation2Service';
  private readonly sessionId: string | null;

  /**
   * Создает экземпляр SoapApi
   * @param authEndpoint Endpoint для авторизации
   * @param apiEndpoint Endpoint для API запросов
   */
  constructor(sessionId = '') {
    this.sessionId = sessionId || null;
  }

  async pingSession(sessionId = this.sessionId ?? '', signal?: AbortSignal): Promise<string> {
    const xmlBody = `
            <SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:SOAP-ENC="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
                <SOAP-ENV:Body>
                    <m:Ping xmlns:m="urn:webservice-electrasoft-ru:types-ewsServerIntf-IewsServer" SOAP-ENV:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
                        <SessionID xsi:type="xsd:string">${sessionId}</SessionID>
                    </m:Ping>
                </SOAP-ENV:Body>
            </SOAP-ENV:Envelope>
        `;
    return await $fetch<string>(this.authEndpoint, {
      method: 'POST',
      body: xmlBody,
      signal,
      responseType: 'text',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
      },
    });
  }
  async login(signal?: AbortSignal): Promise<string> {
    const xmlBody = `
          <soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
            <soap:Body>
              <Login xmlns="urn:schemas-som-ru:tws-reservation">
                <UserAlias xsi:type="xsd:string">Lana2015АТАб</UserAlias>
                <Password xsi:type="xsd:string">Aura-tur15</Password>
                <Language xsi:type="xsd:string">RU</Language>
                <Timeout xsi:type="xsd:unsignedInt">0</Timeout>
              </Login>
            </soap:Body>
          </soap:Envelope>
        `;

    // Отправка запроса
    const response = await $fetch<string>(this.authEndpoint, {
      method: 'POST',
      body: xmlBody,
      signal,
      responseType: 'text',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: 'urn:webservice-electrasoft-ru:types-ewsServerIntf-IewsServer',
      },
    });

    // Парсинг SessionID из ответа
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '',
      parseAttributeValue: true,
      trimValues: true,
    });
    const doc = parser.parse(response);

    // Проверяем наличие ошибок в ответе
    const errorElement = doc['SOAP-ENV:Envelope']?.['SOAP-ENV:Body']?.['Error'];
    if (errorElement) {
      throw new Error('Ошибка при авторизации');
    }

    const sessionIdNode =
      doc['SOAP-ENV:Envelope']?.['SOAP-ENV:Body']?.['NS1:LoginResponse']?.SessionID;
    const sessionId =
      typeof sessionIdNode === 'string'
        ? sessionIdNode
        : typeof sessionIdNode?.['#text'] === 'string'
          ? sessionIdNode['#text']
          : null;

    if (!sessionId) {
      throw new Error('SessionID не найден в ответе');
    }

    return sessionId;
  }
  async getAvailability(
    params: ReservationParams,
    sessionId = this.sessionId ?? '',
    signal?: AbortSignal,
  ): Promise<ReservationAbodeTable> {
    const duration = Math.ceil(
      (new Date(params.checkOutDate).getTime() - new Date(params.checkInDate).getTime()) /
        (1000 * 3600 * 24),
    );
    const escapeXml = (unsafe: string) =>
      unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const xmlBody = `
            <soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
              <soap:Body>
                <GetAbodeReservationTable xmlns="http://tempuri.org/">
                  <SessionID>${sessionId}</SessionID>
                  <TourCIDArray/>
                  <HotelTypeCIDArray/>
                  <HotelGroupCIDArray/>
                  <HotelCIDArray>
                    ${params.hotelCIDs.map((id) => `<string>${escapeXml(id)}</string>`).join('')}
                  </HotelCIDArray>
                  <RoomTypeCIDArray/>
                  <BaseSeatQuantity>-1</BaseSeatQuantity>
                  <ExtSeatQuantity>-1</ExtSeatQuantity>
                  <TouristAgeArray>
                      ${[...(params.childrenAges ?? []), ...Array(params.adults).fill(-1)]
                        .map((age) => `<int>${age}</int>`)
                        .join('')}
                  </TouristAgeArray>
                  <MinPrice>-1</MinPrice>
                  <MaxPrice>-1</MaxPrice>
                  <BeginDateFrom>${params.checkInDate}</BeginDateFrom>
                  <BeginDateTill>${params.checkOutDate}</BeginDateTill>
                  <DurationFrom>${duration}</DurationFrom>
                  <DurationTill>${duration}</DurationTill>
                  <MaxVisitCount>0</MaxVisitCount>
                </GetAbodeReservationTable>
              </soap:Body>
            </soap:Envelope>
        `;
    const responseText = await $fetch<string>(this.apiEndpoint + this.ReservationMethod, {
      method: 'POST',
      body: xmlBody,
      signal,
      responseType: 'text',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
      },
    });
    // Парсим XML в объект
    return XmlUtils.parseXmlToObject(responseText)?.ReservationAbodeTable;
  }
}
