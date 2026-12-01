import type {
  AleanTourOrderContact,
  AleanTourOrderCreateResponse,
  AleanTourOrderFlight,
  AleanTourOrderPackageService,
  AleanTourOrderRequest,
  AleanTourOrderTourist,
  AleanTourOrderTransfer,
} from '#shared/types/dto/alean-tour-order.dto';
import { defineStore } from 'pinia';
import { useAuth } from '~/common/auth/useAuth';
import { transliterateRu } from './transliterateRu';

export type TourBookingStep = 'flights' | 'options' | 'guests' | 'result';

export interface TourFareMeta {
  hasTransfers: boolean;
  transferRequired: boolean;
}

export interface TourOrderPackageInput {
  packageKey: string;
  searchToken: string | null;
  abodeLine: string | null;
  transportationLine: string | null;
  hotelCid: string;
  hotelName: string;
  roomCategoryCid: string;
  roomName: string;
  departCityCid: string;
  departCityName: string;
  tourCid: string | null;
  tourName: string | null;
  packetName: string;
  placing: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  childrenAges: number[];
  stayPrice: number;
  flightPrice: number;
  transferPrice: number;
  totalPrice: number;
  confirmRequired: boolean;
  flight: AleanTourOrderFlight | null;
  transfer: Omit<AleanTourOrderTransfer, 'forConnect' | 'nameBoard' | 'wishes'> | null;
  services: AleanTourOrderPackageService[];
  mealServices: AleanTourOrderPackageService[];
}

function emptyDocument(kind: AleanTourOrderTourist['kind'] = 'adult') {
  return {
    type: kind === 'child' ? ('BIRTH_CERTIFICATE' as const) : ('PASSPORT' as const),
    number: '',
    issuedAt: '',
    country: 'RU',
  };
}

function emptyTourist(
  touristId: string,
  kind: AleanTourOrderTourist['kind'],
  childAge: number | null,
): AleanTourOrderTourist {
  return {
    touristId,
    kind,
    childAge,
    lastName: '',
    firstName: '',
    middleName: '',
    lastNameLat: '',
    firstNameLat: '',
    middleNameLat: '',
    birthday: '',
    gender: null,
    document: emptyDocument(kind),
    phone: '',
  };
}

function emptyContact(): AleanTourOrderContact {
  return {
    email: '',
    phone: '',
  };
}

function touristSlots(adults: number, childrenAges: number[]) {
  const slots: AleanTourOrderTourist[] = [];

  for (let index = 0; index < adults; index += 1) {
    slots.push(emptyTourist(`t${slots.length}`, 'adult', null));
  }

  for (const age of childrenAges) {
    slots.push(emptyTourist(`t${slots.length}`, 'child', age));
  }

  if (!slots.length) {
    slots.push(emptyTourist('t0', 'adult', null));
  }

  return slots;
}

function sameSlot(current: AleanTourOrderTourist, next: AleanTourOrderTourist) {
  return current.kind === next.kind && current.childAge === next.childAge;
}

function fillCustomerFromAuth(
  tourist: AleanTourOrderTourist,
  contact: AleanTourOrderContact,
): { tourist: AleanTourOrderTourist; contact: AleanTourOrderContact } {
  const user = useAuth().user;
  if (!user) {
    return { tourist, contact };
  }

  const firstName = tourist.firstName || user.name || '';
  const lastName = tourist.lastName || user.surname || '';
  const middleName = tourist.middleName || user.patronymic || '';

  return {
    tourist: {
      ...tourist,
      firstName,
      lastName,
      middleName,
      firstNameLat: tourist.firstNameLat || transliterateRu(firstName),
      lastNameLat: tourist.lastNameLat || transliterateRu(lastName),
      middleNameLat: tourist.middleNameLat || transliterateRu(middleName),
      phone: tourist.phone || user.phone || '',
    },
    contact: {
      email: contact.email || user.email || '',
      phone: contact.phone || user.phone || '',
    },
  };
}

const DEV_ADULTS = [
  {
    lastName: 'Иванов',
    firstName: 'Иван',
    middleName: 'Иванович',
    birthday: '1990-05-12',
    gender: 'MALE' as const,
    passport: '4510123456',
  },
  {
    lastName: 'Иванова',
    firstName: 'Мария',
    middleName: 'Петровна',
    birthday: '1992-08-21',
    gender: 'FEMALE' as const,
    passport: '4510654321',
  },
];

function childBirthday(age: number) {
  const year = new Date().getFullYear() - Math.max(age, 1);
  return `${year}-03-15`;
}

function fillDevTourist(tourist: AleanTourOrderTourist, index: number): AleanTourOrderTourist {
  if (!import.meta.dev || tourist.firstName) {
    return tourist;
  }

  if (tourist.kind === 'child') {
    const age = tourist.childAge ?? 7;
    const firstName = 'Алексей';
    const lastName = 'Иванов';
    const middleName = 'Иванович';

    return {
      ...tourist,
      lastName,
      firstName,
      middleName,
      lastNameLat: transliterateRu(lastName),
      firstNameLat: transliterateRu(firstName),
      middleNameLat: transliterateRu(middleName),
      birthday: childBirthday(age),
      gender: 'MALE',
      document: {
        type: 'BIRTH_CERTIFICATE',
        number: `IVАА${String(100000 + index).slice(-6)}`,
        issuedAt: childBirthday(age),
        country: 'RU',
      },
      phone: '+79001234567',
    };
  }

  const mock = DEV_ADULTS[index % DEV_ADULTS.length]!;

  return {
    ...tourist,
    lastName: mock.lastName,
    firstName: mock.firstName,
    middleName: mock.middleName,
    lastNameLat: transliterateRu(mock.lastName),
    firstNameLat: transliterateRu(mock.firstName),
    middleNameLat: transliterateRu(mock.middleName),
    birthday: mock.birthday,
    gender: mock.gender,
    document: {
      type: 'PASSPORT',
      number: mock.passport,
      issuedAt: '2015-06-01',
      country: 'RU',
    },
    phone: '+79001234567',
  };
}

function fillDevContact(contact: AleanTourOrderContact): AleanTourOrderContact {
  if (!import.meta.dev) {
    return contact;
  }

  return {
    email: contact.email || 'test@example.com',
    phone: contact.phone || '+79001234567',
  };
}

export const useTourOrderStore = defineStore(
  'listing-tour-order',
  () => {
    const step = ref<TourBookingStep>('flights');
    const searchKey = ref<string | null>(null);
    const itineraryKey = ref<string | null>(null);
    const fareKey = ref<string | null>(null);
    const transferChoice = ref<string | null | undefined>(undefined);
    const hasTransfers = ref(false);
    const transferRequired = ref(false);
    const order = ref<AleanTourOrderRequest | null>(null);
    const personalDataConsent = ref(false);
    const submission = ref<AleanTourOrderCreateResponse | null>(null);
    const submitting = ref(false);
    const submitError = ref<string | null>(null);

    const transferSettled = computed(() => {
      if (!hasTransfers.value) {
        return true;
      }

      if (transferChoice.value === undefined) {
        return false;
      }

      if (transferRequired.value && transferChoice.value == null) {
        return false;
      }

      return true;
    });
    const flightChosen = computed(() => Boolean(itineraryKey.value));
    const optionsReady = computed(() => Boolean(fareKey.value) && transferSettled.value);
    const resultReady = computed(() => Boolean(submission.value));

    function canEnter(next: TourBookingStep) {
      if (next === 'flights') {
        return true;
      }

      if (next === 'options') {
        return flightChosen.value;
      }

      if (next === 'guests') {
        return optionsReady.value;
      }

      return resultReady.value;
    }

    function clearSubmission() {
      submission.value = null;
      submitError.value = null;
    }

    function clearFare() {
      fareKey.value = null;
      transferChoice.value = undefined;
      hasTransfers.value = false;
      transferRequired.value = false;
      clearSubmission();
    }

    function selectItinerary(key: string) {
      if (itineraryKey.value === key) {
        return;
      }

      itineraryKey.value = key;
      clearFare();

      if (step.value === 'guests' || step.value === 'result') {
        step.value = 'flights';
      }
    }

    function chooseItinerary(key: string) {
      selectItinerary(key);
      step.value = 'options';
    }

    function chooseFare(key: string, meta: TourFareMeta) {
      if (fareKey.value !== key) {
        fareKey.value = key;
        transferChoice.value = undefined;
      }

      hasTransfers.value = meta.hasTransfers;
      transferRequired.value = meta.transferRequired;
    }

    function chooseTransfer(id: string | null) {
      transferChoice.value = id;
    }

    function goTo(next: TourBookingStep) {
      if (!canEnter(next)) {
        return;
      }

      step.value = next;
    }

    function resetSelection() {
      step.value = 'flights';
      itineraryKey.value = null;
      clearFare();
    }

    function clearAll() {
      step.value = 'flights';
      searchKey.value = null;
      itineraryKey.value = null;
      fareKey.value = null;
      transferChoice.value = undefined;
      hasTransfers.value = false;
      transferRequired.value = false;
      order.value = null;
      personalDataConsent.value = false;
      submission.value = null;
      submitting.value = false;
      submitError.value = null;
    }

    function toSearchKey(input: {
      hotelCid: string;
      roomCategoryCid: string;
      departCityCid: string;
      checkIn: string;
      checkOut: string;
      adults: number;
      childrenAges: number[];
    }) {
      const ages = [...input.childrenAges].sort((left, right) => left - right).join(',');

      return [
        input.hotelCid,
        input.roomCategoryCid,
        input.departCityCid,
        input.checkIn,
        input.checkOut,
        `a${input.adults}`,
        `k${ages}`,
      ].join('|');
    }

    function packageMatchesSearch(
      input: {
        hotelCid: string;
        roomCategoryCid: string;
        departCityCid: string;
        checkIn: string;
        checkOut: string;
        adults: number;
        childrenAges: number[];
      },
    ) {
      const pkg = order.value?.package;

      if (!pkg) {
        return false;
      }

      const ages = [...pkg.childrenAges].sort((left, right) => left - right).join(',');
      const nextAges = [...input.childrenAges].sort((left, right) => left - right).join(',');

      return (
        pkg.hotelCid === input.hotelCid &&
        pkg.roomCategoryCid === input.roomCategoryCid &&
        pkg.departCityCid === input.departCityCid &&
        pkg.checkIn === input.checkIn &&
        pkg.checkOut === input.checkOut &&
        pkg.adults === input.adults &&
        ages === nextAges
      );
    }

    function syncSearch(input: {
      hotelCid: string;
      roomCategoryCid: string;
      departCityCid: string;
      checkIn: string;
      checkOut: string;
      adults: number;
      childrenAges: number[];
    }) {
      const key = toSearchKey(input);

      // result из localStorage после заявки не оставляем — только живой экран до ухода
      if (step.value === 'result' || submission.value) {
        clearAll();
        searchKey.value = key;
        return;
      }

      if (searchKey.value === key) {
        return;
      }

      // Hydrate без searchKey: не затираем уже заполненную анкету того же поиска
      if (!searchKey.value && packageMatchesSearch(input)) {
        searchKey.value = key;
        return;
      }

      clearAll();
      searchKey.value = key;
    }

    function invalidateFare() {
      clearFare();

      if (step.value === 'guests' || step.value === 'result') {
        step.value = 'options';
      }
    }

    function clampStep() {
      if (canEnter(step.value)) {
        return;
      }

      if (canEnter('guests')) {
        step.value = 'guests';
        return;
      }

      step.value = canEnter('options') ? 'options' : 'flights';
    }

    async function submitOrder() {
      if (!order.value || submitting.value || !personalDataConsent.value) {
        return false;
      }

      submitting.value = true;
      submitError.value = null;

      try {
        submission.value = await $fetch<AleanTourOrderCreateResponse>(
          '/api/alean-tours/booking/create',
          {
            method: 'POST',
            body: {
              ...order.value,
              personalDataConsent: personalDataConsent.value,
            },
          },
        );
        step.value = 'result';
        return true;
      } catch {
        submitError.value = 'Не удалось отправить заявку. Попробуйте ещё раз.';
        return false;
      } finally {
        submitting.value = false;
      }
    }

    function prepare(input: TourOrderPackageInput) {
      const previous = order.value;
      const slots = touristSlots(input.adults, input.childrenAges);
      const tourists = slots.map((slot, index) => {
        const current = previous?.tourists[index];

        if (!current || !sameSlot(current, slot)) {
          return fillDevTourist(slot, index);
        }

        return fillDevTourist(
          {
            ...current,
            touristId: slot.touristId,
            document: { ...current.document },
          },
          index,
        );
      });

      const previousTransfer = previous?.package.transfer;
      const contactBase = previous?.contact ? { ...previous.contact } : emptyContact();
      const first = tourists[0];
      const filled = first
        ? fillCustomerFromAuth(first, contactBase)
        : { tourist: null, contact: contactBase };

      if (filled.tourist && tourists[0]) {
        tourists[0] = fillDevTourist(filled.tourist, 0);
      }

      if (import.meta.dev) {
        personalDataConsent.value = true;
      }

      order.value = {
        package: {
          searchToken: input.searchToken,
          abodeLine: input.abodeLine,
          transportationLine: input.transportationLine,
          packageKey: input.packageKey,
          hotelCid: input.hotelCid,
          hotelName: input.hotelName,
          roomCategoryCid: input.roomCategoryCid,
          roomName: input.roomName,
          departCityCid: input.departCityCid,
          departCityName: input.departCityName,
          tourCid: input.tourCid,
          tourName: input.tourName,
          packetName: input.packetName,
          placing: input.placing,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          nights: input.nights,
          adults: input.adults,
          childrenAges: [...input.childrenAges],
          stayPrice: input.stayPrice,
          flightPrice: input.flightPrice,
          transferPrice: input.transferPrice,
          totalPrice: input.totalPrice,
          confirmRequired: input.confirmRequired,
          flight: input.flight
            ? {
                ...input.flight,
                outbound: { ...input.flight.outbound },
                inbound: { ...input.flight.inbound },
                services: [...input.flight.services],
              }
            : null,
          transfer: input.transfer
            ? {
                ...input.transfer,
                forConnect:
                  previousTransfer?.id === input.transfer.id && previousTransfer.forConnect
                    ? previousTransfer.forConnect
                    : import.meta.dev
                      ? '+79001234567'
                      : '',
                nameBoard:
                  previousTransfer?.id === input.transfer.id && previousTransfer.nameBoard
                    ? previousTransfer.nameBoard
                    : import.meta.dev
                      ? 'IVANOV'
                      : '',
                wishes:
                  previousTransfer?.id === input.transfer.id
                    ? previousTransfer.wishes
                    : '',
              }
            : null,
          services: input.services.map((service) => ({ ...service })),
          mealServices: input.mealServices.map((service) => ({ ...service })),
        },
        tourists,
        contact: fillDevContact(filled.contact),
      };
    }

    function patchContact(patch: Partial<AleanTourOrderContact>) {
      if (!order.value) {
        return;
      }

      // Перезапись order целиком — иначе pinia persist не видит глубокие мутации.
      order.value = {
        ...order.value,
        contact: { ...order.value.contact, ...patch },
      };
    }

    function patchTourist(touristId: string, patch: Partial<AleanTourOrderTourist>) {
      if (!order.value) {
        return;
      }

      order.value = {
        ...order.value,
        tourists: order.value.tourists.map((tourist) => {
          if (tourist.touristId !== touristId) {
            return tourist;
          }

          const { document, ...rest } = patch;

          return {
            ...tourist,
            ...rest,
            document: document ? { ...tourist.document, ...document } : tourist.document,
          };
        }),
      };
    }

    function patchTransfer(
      patch: Partial<Pick<AleanTourOrderTransfer, 'forConnect' | 'nameBoard' | 'wishes'>>,
    ) {
      if (!order.value?.package.transfer) {
        return;
      }

      order.value = {
        ...order.value,
        package: {
          ...order.value.package,
          transfer: {
            ...order.value.package.transfer,
            ...patch,
          },
        },
      };
    }

    return {
      step,
      searchKey,
      itineraryKey,
      fareKey,
      transferChoice,
      hasTransfers,
      transferRequired,
      flightChosen,
      optionsReady,
      resultReady,
      order,
      personalDataConsent,
      submission,
      submitting,
      submitError,
      canEnter,
      selectItinerary,
      chooseItinerary,
      chooseFare,
      chooseTransfer,
      goTo,
      resetSelection,
      clearAll,
      syncSearch,
      invalidateFare,
      clampStep,
      submitOrder,
      prepare,
      patchContact,
      patchTourist,
      patchTransfer,
    };
  },
  {
    persist: {
      key: 'listing-tour-order',
      // В Nuxt дефолт — cookies (~4KB), анкета туда не влезает.
      storage: piniaPluginPersistedstate.localStorage(),
      pick: [
        'step',
        'searchKey',
        'itineraryKey',
        'fareKey',
        'transferChoice',
        'hasTransfers',
        'transferRequired',
        'order',
        'personalDataConsent',
        'submission',
      ],
    },
  },
);
