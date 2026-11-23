import { XMLParser } from 'fast-xml-parser';
import { XmlUtils } from '~~/server/utils/xml.utils';
import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';

function escapeTourXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export interface TourPackageQuery {
  sessionId: string;
  hotelCid: string;
  departureTownCid: string;
  beginDateFrom: string;
  beginDateTill: string;
  durationFrom: number;
  durationTill: number;
  touristAges?: number[];
}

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

  /**
   * Полный пакет одного отеля: номера, рейсы, трансфер. Для страницы объекта, не для каталога.
   * Возвращает сырой SOAP XML. В карточку его превращает toTourCard.
   * TransportTypeCID зафиксирован как `samolet`. Турист-взрослый передаётся возрастом -1.
   */
  async getTourPackageReservationTable(
    query: TourPackageQuery,
    signal?: AbortSignal,
  ): Promise<string> {
    const touristAges = query.touristAges ?? [-1, -1];
    const ageItems = touristAges.map((age) => `<item xsi:type="xsd:int">${age}</item>`).join('');
    const xmlBody = `
      <SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:SOAP-ENC="http://schemas.xmlsoap.org/soap/encoding/">
        <SOAP-ENV:Body SOAP-ENV:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/" xmlns:NS2="urn:webservice-electrasoft-ru:types-twsCommonTypes">
          <NS1:GetTourPackageReservationTable xmlns:NS1="urn:webservice-electrasoft-ru:types-twsReservation2ServiceIntf-ItwsReservation2Service">
            <SessionID xsi:type="xsd:string">${escapeTourXml(query.sessionId)}</SessionID>
            <TourCIDArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:string[0]"/>
            <HotelTypeCIDArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:string[0]"/>
            <HotelGroupCIDArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:string[0]"/>
            <HotelCIDArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:string[1]">
              <item xsi:type="xsd:string">${escapeTourXml(query.hotelCid)}</item>
            </HotelCIDArray>
            <RoomTypeCIDArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:string[0]"/>
            <BaseSeatQuantity xsi:type="xsd:int">-1</BaseSeatQuantity>
            <ExtSeatQuantity xsi:type="xsd:int">-1</ExtSeatQuantity>
            <TouristAgeArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:int[${touristAges.length}]">
              ${ageItems}
            </TouristAgeArray>
            <MinPrice xsi:type="xsd:double">-1</MinPrice>
            <MaxPrice xsi:type="xsd:double">-1</MaxPrice>
            <SearchDateKind xsi:type="NS2:TtwsSearchDateKind">sdkAbodeDateDuration</SearchDateKind>
            <BeginDateFrom xsi:type="xsd:date">${escapeTourXml(query.beginDateFrom)}</BeginDateFrom>
            <BeginDateTill xsi:type="xsd:date">${escapeTourXml(query.beginDateTill)}</BeginDateTill>
            <EndDateFrom xsi:type="xsd:date"/>
            <EndDateTill xsi:type="xsd:date"/>
            <DurationFrom xsi:type="xsd:int">${query.durationFrom}</DurationFrom>
            <DurationTill xsi:type="xsd:int">${query.durationTill}</DurationTill>
            <DepartureTownCID xsi:type="xsd:string">${escapeTourXml(query.departureTownCid)}</DepartureTownCID>
            <DeparturePortCID xsi:type="xsd:string"/>
            <TransportTypeCID xsi:type="xsd:string">samolet</TransportTypeCID>
            <MaxVisitCount xsi:type="xsd:int">0</MaxVisitCount>
            <MaxOfferCount xsi:type="xsd:int">0</MaxOfferCount>
            <BaggagePlaces xsi:type="xsd:int">0</BaggagePlaces>
            <Banner xsi:type="xsd:string"/>
          </NS1:GetTourPackageReservationTable>
        </SOAP-ENV:Body>
      </SOAP-ENV:Envelope>
    `;

    return $fetch<string>(`${this.apiEndpoint}${this.ReservationMethod}`, {
      method: 'POST',
      body: xmlBody,
      signal,
      timeout: 120_000,
      responseType: 'text',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction:
          'urn:webservice-electrasoft-ru:types-twsReservation2ServiceIntf-ItwsReservation2Service',
      },
    });
  }

  async getAbodeReservationLineTourPackage(
    query: {
      sessionId: string;
      reservationLine: string;
      searchToken: string;
      beginDateFrom: string;
      beginDateTill: string;
      durationFrom: number;
      durationTill: number;
      departureTownCid: string;
      baggagePlaces: number;
    },
    signal?: AbortSignal,
  ): Promise<string> {
    const xmlBody = `
      <SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:SOAP-ENC="http://schemas.xmlsoap.org/soap/encoding/">
        <SOAP-ENV:Body SOAP-ENV:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/" xmlns:NS2="urn:webservice-electrasoft-ru:types-twsCommonTypes">
          <NS1:GetAbodeReservationLineTourPackage xmlns:NS1="urn:webservice-electrasoft-ru:types-twsReservation2ServiceIntf-ItwsReservation2Service">
            <SessionID xsi:type="xsd:string">${escapeTourXml(query.sessionId)}</SessionID>
            <ReservationLine xsi:type="xsd:string">${escapeTourXml(query.reservationLine)}</ReservationLine>
            <SearchDateKind xsi:type="NS2:TtwsSearchDateKind">sdkAbodeDateDuration</SearchDateKind>
            <BeginDateFrom xsi:type="xsd:date">${escapeTourXml(query.beginDateFrom)}</BeginDateFrom>
            <BeginDateTill xsi:type="xsd:date">${escapeTourXml(query.beginDateTill)}</BeginDateTill>
            <EndDateFrom xsi:type="xsd:date"/>
            <EndDateTill xsi:type="xsd:date"/>
            <DurationFrom xsi:type="xsd:int">${query.durationFrom}</DurationFrom>
            <DurationTill xsi:type="xsd:int">${query.durationTill}</DurationTill>
            <DepartureTownCID xsi:type="xsd:string">${escapeTourXml(query.departureTownCid)}</DepartureTownCID>
            <DeparturePortCID xsi:type="xsd:string"/>
            <TransportTypeCID xsi:type="xsd:string">samolet</TransportTypeCID>
            <SearchToken xsi:type="xsd:string">${escapeTourXml(query.searchToken)}</SearchToken>
            <BaggagePlaces xsi:type="xsd:int">${query.baggagePlaces}</BaggagePlaces>
          </NS1:GetAbodeReservationLineTourPackage>
        </SOAP-ENV:Body>
      </SOAP-ENV:Envelope>
    `;

    return $fetch<string>(`${this.apiEndpoint}${this.ReservationMethod}`, {
      method: 'POST',
      body: xmlBody,
      signal,
      timeout: 120_000,
      responseType: 'text',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction:
          'urn:webservice-electrasoft-ru:types-twsReservation2ServiceIntf-ItwsReservation2Service',
      },
    });
  }

  async makeTourPackageReservation(
    sessionId: string,
    reservationDataXml: string,
    signal?: AbortSignal,
  ) {
    return this.reservationCall(
      'MakeTourPackageReservation',
      `
        <SessionID xsi:type="xsd:string">${escapeTourXml(sessionId)}</SessionID>
        <ReservationDataXML xsi:type="xsd:string">${escapeTourXml(reservationDataXml)}</ReservationDataXML>
        <MakeCustomerInvoice xsi:type="xsd:boolean">false</MakeCustomerInvoice>
      `,
      signal,
    );
  }

  async makeCustomerInvoice(
    sessionId: string,
    orderBookNumber: string,
    orderNumbers: string[],
    signal?: AbortSignal,
  ) {
    const items = orderNumbers
      .map((number) => `<item xsi:type="xsd:int">${escapeTourXml(number)}</item>`)
      .join('');

    return this.reservationCall(
      'MakeCustomerInvoice',
      `
        <SessionID xsi:type="xsd:string">${escapeTourXml(sessionId)}</SessionID>
        <OrderBookNumber xsi:type="xsd:int">${escapeTourXml(orderBookNumber)}</OrderBookNumber>
        <OrderNumberArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:int[${orderNumbers.length}]">${items}</OrderNumberArray>
        <ReInvoice xsi:type="xsd:boolean">false</ReInvoice>
        <PromoCodeArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:string[0]"/>
      `,
      signal,
    );
  }

  async getCustomerInvoiceDetail(sessionId: string, invoiceNumber: string, signal?: AbortSignal) {
    return this.reservationCall(
      'GetCustomerInvoiceDetail',
      `
        <SessionID xsi:type="xsd:string">${escapeTourXml(sessionId)}</SessionID>
        <CustomerInvoiceNumber xsi:type="xsd:int">${escapeTourXml(invoiceNumber)}</CustomerInvoiceNumber>
      `,
      signal,
    );
  }

  /**
   * Лёгкое расписание вылетов по туру и городу, без отелей и цен.
   * TripDetail=false — только факт перевозки по датам.
   */
  async getTransportationTimetable(
    query: {
      sessionId: string;
      tourCids: string[];
      departureBeginDate: string;
      departureEndDate: string;
      departureTownCid: string;
      transportTypeCid?: string;
      tripDetail?: boolean;
    },
    signal?: AbortSignal,
  ): Promise<string> {
    const tourItems = query.tourCids.map((cid) => `<item>${escapeTourXml(cid)}</item>`).join('');
    const tripDetail = query.tripDetail ?? false;

    return this.reservationCall(
      'GetTransportationTimetable',
      `
        <SessionID xsi:type="xsd:string">${escapeTourXml(query.sessionId)}</SessionID>
        <TourCIDArray xsi:type="SOAP-ENC:Array" SOAP-ENC:arrayType="xsd:string[${query.tourCids.length}]">
          ${tourItems}
        </TourCIDArray>
        <DepartureBeginDate xsi:type="xsd:date">${escapeTourXml(query.departureBeginDate)}</DepartureBeginDate>
        <DepartureEndDate xsi:type="xsd:date">${escapeTourXml(query.departureEndDate)}</DepartureEndDate>
        <DepartureTownCID xsi:type="xsd:string">${escapeTourXml(query.departureTownCid)}</DepartureTownCID>
        <DeparturePortCID xsi:type="xsd:string"/>
        <TransportTypeCID xsi:type="xsd:string">${escapeTourXml(query.transportTypeCid ?? 'samolet')}</TransportTypeCID>
        <TripDetail xsi:type="xsd:boolean">${tripDetail}</TripDetail>
      `,
      signal,
    );
  }

  async checkAvoidOrderBook(sessionId: string, orderBookNumber: string, signal?: AbortSignal) {
    return this.reservationCall(
      'CheckAvoidOrderBook',
      `
        <SessionID xsi:type="xsd:string">${escapeTourXml(sessionId)}</SessionID>
        <OrderBookNumber xsi:type="xsd:int">${escapeTourXml(orderBookNumber)}</OrderBookNumber>
      `,
      signal,
    );
  }

  private reservationCall(method: string, inner: string, signal?: AbortSignal) {
    const xmlBody = `
      <SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:SOAP-ENC="http://schemas.xmlsoap.org/soap/encoding/">
        <SOAP-ENV:Body SOAP-ENV:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
          <NS1:${method} xmlns:NS1="urn:webservice-electrasoft-ru:types-twsReservation2ServiceIntf-ItwsReservation2Service">
            ${inner}
          </NS1:${method}>
        </SOAP-ENV:Body>
      </SOAP-ENV:Envelope>
    `;

    return $fetch<string>(`${this.apiEndpoint}${this.ReservationMethod}`, {
      method: 'POST',
      body: xmlBody,
      signal,
      timeout: 120_000,
      responseType: 'text',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: `urn:webservice-electrasoft-ru:types-twsReservation2ServiceIntf-ItwsReservation2Service#${method}`,
      },
    });
  }
}
