import type { MaybeRefOrGetter } from 'vue'
import type { BookingCreateDTO } from '#shared/types/dto/booking.dto'
import type { AleanHotelDescription } from '#shared/types/response/alean.response'
import type {
  BookingAdminDetailResponse,
  BookingStatus
} from '#shared/types/response/booking.response'
import type {
  ListingLookupItem,
  ManualListingDataResponse
} from '#shared/types/response/listing.response'
import type { ListingBookingUserResponse } from '~/common/types/booking-admin'
import type {
  BookingDatesState,
  BookingGuest,
  BookingPeopleCount,
  HotelBookingCalculationResponse,
  HotelBookingOffer,
  ManualBookingCalculationResponse
} from '~/modules/Listing/entities/booking/model/checkout.types'
import { computed, ref, toValue, watch } from 'vue'
import { formatLocalDate, parseLocalDate } from '#shared/booking/stayQuery'
import { apiFetch, readApiErrorMessage } from '~/common/api/client'
import { PREPAY_PERCENT } from '~/common/lib/listing/constants'
import { ListingBookingApi } from '~/modules/Listing/entities/booking/api/listingBookingApi'
import { watchCheckoutInput } from '~/modules/Listing/features/booking-checkout/model/watchCheckoutInput'

export interface BookingRoomOption {
  id: number
  name: string
  meta: string
}

export interface BookingPriceView {
  totalPrice: number
  dailyPrice: number
  nightsCount: number
  prepay: number
  atCheckIn: number
}

export interface BookingGuestFormState {
  userName: string
  userSurname: string
  userPatronymic: string
  userPhone: string
  userEmail: string
  comment: string
  transfer: boolean
  transferComment: string
  status: BookingStatus
  guests: BookingGuest[]
  userId: number | null
}

function emptyGuestForm(): BookingGuestFormState {
  return {
    userName: '',
    userSurname: '',
    userPatronymic: '',
    userPhone: '',
    userEmail: '',
    comment: '',
    transfer: false,
    transferComment: '',
    status: 'PENDING',
    guests: [],
    userId: null
  }
}

function nightsBetween(checkIn: Date, checkOut: Date) {
  const start = Date.UTC(checkIn.getFullYear(), checkIn.getMonth(), checkIn.getDate())
  const end = Date.UTC(checkOut.getFullYear(), checkOut.getMonth(), checkOut.getDate())
  return Math.max(Math.round((end - start) / 86_400_000), 0)
}

function formatAccommodation(input: string) {
  return input
    .replace(/(\d)([а-яА-Я])/g, '$1 $2')
    .replace(/\s*\+\s*/g, ' + ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function useBookingCrud(
  mode: MaybeRefOrGetter<'create' | 'edit'>,
  bookingId: MaybeRefOrGetter<number | null>
) {
  const pageLoading = ref(false)
  const pageError = ref('')
  const listingLoading = ref(false)
  const listingError = ref('')
  const detail = ref<BookingAdminDetailResponse | null>(null)
  const listing = ref<ManualListingDataResponse | null>(null)
  const hotel = ref<AleanHotelDescription | null>(null)
  const bookingDates = ref<BookingDatesState>({ checkIn: null, checkOut: null })
  const peopleCount = ref<BookingPeopleCount>({ adults: 2, children: 0, childrenAges: [] })
  const dateModalOpen = ref(false)
  const roomId = ref<number | null>(null)
  const calculation = ref<HotelBookingCalculationResponse | null>(null)
  const selectedOfferKey = ref<string | null>(null)
  const preferredPacketName = ref<string | null>(null)
  const preferredPlacingName = ref<string | null>(null)
  const offerMissing = ref(false)
  const offersLoading = ref(false)
  const offersError = ref('')
  const priceResult = ref<ManualBookingCalculationResponse | null>(null)
  const priceLoading = ref(false)
  const priceError = ref('')
  const customTotal = ref<number | null>(null)
  const customPrepay = ref<number | null>(null)
  const manualPacketName = ref('')
  const manualPlacingName = ref('')
  const totalEdited = ref(false)
  const prepayEdited = ref(false)
  const guestForm = ref<BookingGuestFormState>(emptyGuestForm())
  const submitPending = ref(false)
  const submitError = ref('')
  const submitSuccess = ref(false)
  const hydrating = ref(false)
  let quoteRequest = 0

  const isEdit = computed(() => toValue(mode) === 'edit')
  const isAlean = computed(
    () =>
      hotel.value?.sourceType === 'ALEAN'
      || listing.value?.sourceType === 'ALEAN'
      || detail.value?.listing.sourceType === 'ALEAN'
  )
  const listingId = computed(
    () => hotel.value?.id ?? listing.value?.id ?? detail.value?.listingId ?? null
  )
  const objectTitle = computed(
    () => hotel.value?.title || listing.value?.title || detail.value?.listing.title || ''
  )
  const objectAddress = computed(
    () => hotel.value?.address || listing.value?.address || detail.value?.listing.address || ''
  )
  const pageTitle = computed(
    () => objectTitle.value || (isEdit.value ? 'Редактирование брони' : 'Новая бронь')
  )
  const pageLabel = computed(() => (isEdit.value ? 'Редактирование брони' : 'Создание брони'))

  const rooms = computed<BookingRoomOption[]>(() => {
    if (hotel.value) {
      return hotel.value.RoomCategoryList.filter(room => !room.Inactive).map(room => ({
        id: room.id,
        name: room.RoomCategoryName || room.RoomCategoryShortName,
        meta: [
          room.BaseSeatQuantity
            ? `${room.BaseSeatQuantity} осн.`
            : '',
          room.ExtSeatQuantity
            ? `${room.ExtSeatQuantity} доп.`
            : '',
          room.RoomArea
            ? `${room.RoomArea} м²`
            : ''
        ]
          .filter(Boolean)
          .join(' · ')
      }))
    }

    return (listing.value?.rooms ?? []).map(room => ({
      id: room.id,
      name: room.name,
      meta: [
        room.places
          ? `${room.places} осн.`
          : '',
        room.extraPlaces
          ? `${room.extraPlaces} доп.`
          : '',
        room.area
          ? `${room.area} м²`
          : ''
      ]
        .filter(Boolean)
        .join(' · ')
    }))
  })

  const hasRooms = computed(() => rooms.value.length > 0)
  const selectedRoom = computed(() => rooms.value.find(room => room.id === roomId.value) ?? null)
  const selectedOffer = computed(
    () =>
      calculation.value?.offers.find(offer => offer.offerKey === selectedOfferKey.value) ?? null
  )

  const summaryImage = computed(() => {
    if (hotel.value && roomId.value) {
      const room = hotel.value.RoomCategoryList.find(item => item.id === roomId.value)
      return room?.RoomImageList?.[0]?.Url ?? hotel.value.HotelImageList?.[0]?.Url ?? null
    }

    if (listing.value && roomId.value) {
      const room = listing.value.rooms.find(item => item.id === roomId.value)
      const photo = [
        ...(room?.photos ?? [])
      ].sort((left, right) => left.index - right.index)[0]
      if (photo)
        return photo.urlMin || photo.urlFull
    }

    const photo = [
      ...(listing.value?.photos ?? [])
    ].sort(
      (left, right) => left.index - right.index
    )[0]
    return photo?.urlMin || photo?.urlFull || hotel.value?.HotelImageList?.[0]?.Url || null
  })

  const calculatedPrice = computed<BookingPriceView | null>(() => {
    if (isAlean.value) {
      const offer = selectedOffer.value
      if (!offer)
        return null
      const prepay = Math.round(offer.totalPrice * PREPAY_PERCENT)
      return {
        totalPrice: offer.totalPrice,
        dailyPrice: offer.dailyPrice,
        nightsCount: offer.nightsCount,
        prepay,
        atCheckIn: offer.totalPrice - prepay
      }
    }

    return priceResult.value?.price ?? null
  })

  const stayNights = computed(() => {
    if (calculatedPrice.value?.nightsCount)
      return calculatedPrice.value.nightsCount
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut)
      return 0
    return nightsBetween(bookingDates.value.checkIn, bookingDates.value.checkOut)
  })

  const effectiveTotal = computed(
    () => customTotal.value ?? calculatedPrice.value?.totalPrice ?? null
  )
  const effectivePrepay = computed(() => {
    if (customPrepay.value != null)
      return customPrepay.value
    if (totalEdited.value && effectiveTotal.value != null) {
      return Math.round(effectiveTotal.value * PREPAY_PERCENT)
    }
    return calculatedPrice.value?.prepay ?? null
  })
  const effectiveDaily = computed(() => {
    if (effectiveTotal.value == null || stayNights.value <= 0)
      return null
    return Math.trunc(effectiveTotal.value / stayNights.value)
  })

  const chosenUserLabel = computed(() => {
    const name = [
      guestForm.value.userName,
      guestForm.value.userSurname,
      guestForm.value.userPatronymic
    ]
      .filter(Boolean)
      .join(' ')
    return guestForm.value.userId
      ? name || `Пользователь №${guestForm.value.userId}`
      : ''
  })

  function stayApiDates() {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut)
      return null
    return {
      checkIn: formatLocalDate(bookingDates.value.checkIn),
      checkOut: formatLocalDate(bookingDates.value.checkOut)
    }
  }

  function chooseOffer(offers: HotelBookingOffer[]) {
    if (!offers.length) {
      selectedOfferKey.value = null
      offerMissing.value = Boolean(preferredPacketName.value)
      return
    }

    if (!preferredPacketName.value) {
      selectedOfferKey.value = offers[0]?.offerKey ?? null
      offerMissing.value = false
      return
    }

    const matched = offers.find(
      offer =>
        offer.packetName === preferredPacketName.value
        && offer.placingName === preferredPlacingName.value
    )
    selectedOfferKey.value = matched?.offerKey ?? null
    offerMissing.value = !matched
  }

  async function loadQuote() {
    const request = ++quoteRequest
    const dates = stayApiDates()

    if (!dates || listingId.value == null) {
      calculation.value = null
      priceResult.value = null
      offersError.value = ''
      priceError.value = ''
      return
    }

    try {
      if (isAlean.value) {
        if (!roomId.value || !hotel.value?.CID) {
          calculation.value = null
          offersError.value = ''
          return
        }

        offersLoading.value = true
        offersError.value = ''
        const result = await apiFetch<HotelBookingCalculationResponse>(
          '/api/booking/hotel/calculate',
          {
            method: 'POST',
            body: {
              cid: hotel.value.CID,
              roomId: roomId.value,
              checkIn: dates.checkIn,
              checkOut: dates.checkOut,
              adults: peopleCount.value.adults,
              childrenAges: peopleCount.value.childrenAges
            }
          }
        )
        if (request !== quoteRequest)
          return
        calculation.value = result
        chooseOffer(result.offers)
        return
      }

      if (hasRooms.value && !roomId.value) {
        priceResult.value = null
        priceError.value = ''
        return
      }

      priceLoading.value = true
      priceError.value = ''
      const result = await apiFetch<ManualBookingCalculationResponse>(
        '/api/booking/listing/calculate',
        {
          method: 'POST',
          body: {
            listingId: listingId.value,
            roomId: roomId.value,
            checkIn: dates.checkIn,
            checkOut: dates.checkOut,
            adults: peopleCount.value.adults,
            childrenAges: peopleCount.value.childrenAges
          }
        }
      )
      if (request !== quoteRequest)
        return
      priceResult.value = result
    } catch (error) {
      if (request !== quoteRequest)
        return
      if (isAlean.value) {
        calculation.value = null
        selectedOfferKey.value = null
        offersError.value = readApiErrorMessage(error, 'Не удалось получить варианты размещения.')
      } else {
        priceResult.value = null
        priceError.value = readApiErrorMessage(error, 'Не удалось рассчитать стоимость.')
      }
    } finally {
      if (request === quoteRequest) {
        offersLoading.value = false
        priceLoading.value = false
      }
    }
  }

  function resetQuote() {
    quoteRequest += 1
    roomId.value = null
    calculation.value = null
    priceResult.value = null
    selectedOfferKey.value = null
    preferredPacketName.value = null
    preferredPlacingName.value = null
    offerMissing.value = false
    offersLoading.value = false
    offersError.value = ''
    priceLoading.value = false
    priceError.value = ''
    customTotal.value = null
    customPrepay.value = null
    manualPacketName.value = ''
    manualPlacingName.value = ''
    totalEdited.value = false
    prepayEdited.value = false
  }

  function clearListing() {
    listing.value = null
    hotel.value = null
    listingError.value = ''
    resetQuote()
  }

  async function selectListing(item: ListingLookupItem) {
    listingLoading.value = true
    listingError.value = ''
    submitSuccess.value = false
    resetQuote()

    try {
      if (item.sourceType === 'ALEAN') {
        if (!item.cid) {
          listingError.value = 'У отеля нет идентификатора Alean.'
          return
        }
        hotel.value = await apiFetch<AleanHotelDescription>(`/api/alean/hotel/${item.cid}`)
        listing.value = null
      } else {
        listing.value = await apiFetch<ManualListingDataResponse>(`/api/listing/${item.id}`)
        hotel.value = null
      }
      await loadQuote()
    } catch (error) {
      hotel.value = null
      listing.value = null
      listingError.value = readApiErrorMessage(error, 'Не удалось загрузить объект.')
    } finally {
      listingLoading.value = false
    }
  }

  function handleDateSave(dates: { from: Date, to: Date }) {
    bookingDates.value = {
      checkIn: dates.from,
      checkOut: dates.to
    }
  }

  function onTotalInput(value: string | number | null) {
    if (value === '' || value == null) {
      customTotal.value = null
      totalEdited.value = false
      return
    }

    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 0)
      return
    customTotal.value = Math.round(parsed)
    totalEdited.value = true
  }

  function onPrepayInput(value: string | number | null) {
    if (value === '' || value == null) {
      customPrepay.value = null
      prepayEdited.value = false
      return
    }

    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 0)
      return
    customPrepay.value = Math.round(parsed)
    prepayEdited.value = true
  }

  function resetCustomPrices() {
    customTotal.value = null
    customPrepay.value = null
    totalEdited.value = false
    prepayEdited.value = false
  }

  function applyUser(user: ListingBookingUserResponse) {
    guestForm.value.userId = user.id
    guestForm.value.userName = user.name || ''
    guestForm.value.userSurname = user.surname || ''
    guestForm.value.userPatronymic = user.patronymic || ''
    guestForm.value.userPhone = user.phone || ''
    guestForm.value.userEmail = user.email || ''
  }

  function syncGuests() {
    if (hydrating.value)
      return

    if (!isAlean.value) {
      guestForm.value.guests = []
      return
    }

    const count = Math.max(peopleCount.value.adults + peopleCount.value.childrenAges.length - 1, 0)
    const next = guestForm.value.guests.slice(0, count)
    while (next.length < count) {
      next.push({ name: '', surname: '', patronymic: '' })
    }
    guestForm.value.guests = next
  }

  async function loadBooking(id: number) {
    pageLoading.value = true
    pageError.value = ''
    hydrating.value = true

    try {
      const booking = await apiFetch<BookingAdminDetailResponse>(`/api/bookings/${id}`)
      detail.value = booking
      if (booking.listing.sourceType === 'ALEAN') {
        if (!booking.listing.CID) {
          pageError.value = 'У отеля нет идентификатора Alean.'
          return
        }
        hotel.value = await apiFetch<AleanHotelDescription>(
          `/api/alean/hotel/${booking.listing.CID}`
        )
        listing.value = null
      } else {
        listing.value = await apiFetch<ManualListingDataResponse>(
          `/api/listing/${booking.listing.id}`
        )
        hotel.value = null
      }

      bookingDates.value = {
        checkIn: parseLocalDate(booking.checkIn),
        checkOut: parseLocalDate(booking.checkOut)
      }
      peopleCount.value = {
        adults: booking.adults || 1,
        children: booking.childrenAges.length || booking.childrens || 0,
        childrenAges: [...booking.childrenAges]
      }
      roomId.value = booking.listing.sourceType === 'ALEAN'
        ? booking.aleanRoomId
        : booking.roomId
      preferredPacketName.value = booking.aleanBookingPacket?.packetName ?? null
      preferredPlacingName.value = booking.aleanBookingPacket?.placingName ?? null
      customTotal.value = booking.totalPrice
      customPrepay.value = booking.prepay
      manualPacketName.value = booking.aleanBookingPacket?.packetName ?? ''
      manualPlacingName.value = booking.aleanBookingPacket?.placingName ?? ''
      totalEdited.value = true
      prepayEdited.value = true
      guestForm.value = {
        userName: booking.userName,
        userSurname: booking.userSurname,
        userPatronymic: booking.userPatronymic || '',
        userPhone: booking.userPhone,
        userEmail: booking.userEmail || '',
        comment: booking.comment || '',
        transfer: booking.transfer,
        transferComment: booking.transferComment || '',
        status: booking.status,
        guests: booking.guests.map(guest => ({
          name: guest.name,
          surname: guest.surname,
          patronymic: guest.patronymic || ''
        })),
        userId: booking.userId
      }
    } catch (error) {
      pageError.value = readApiErrorMessage(error, 'Не удалось загрузить бронирование.')
    } finally {
      hydrating.value = false
      pageLoading.value = false
      syncGuests()
      await loadQuote()
    }
  }

  function validateBeforeSave() {
    if (listingId.value == null)
      return 'Выберите объект.'
    const dates = stayApiDates()
    if (!dates)
      return 'Выберите даты проживания.'
    if (hasRooms.value && !roomId.value)
      return 'Выберите номер.'
    if (effectiveTotal.value == null || effectivePrepay.value == null || stayNights.value <= 0) {
      return isAlean.value && !selectedOffer.value
        ? 'Варианты размещения не получены. Укажите итоговую цену.'
        : 'Укажите стоимость или дождитесь расчёта.'
    }
    if (guestForm.value.userName.trim().length < 2)
      return 'Введите имя гостя.'
    if (guestForm.value.userSurname.trim().length < 2)
      return 'Введите фамилию гостя.'
    if (guestForm.value.userPhone.replace(/\D/g, '').length < 10)
      return 'Введите телефон гостя.'
    if (
      isAlean.value
      && guestForm.value.guests.some(guest => !guest.name.trim() || !guest.surname.trim())
    ) {
      return 'Заполните данные дополнительных гостей.'
    }
    return ''
  }

  function buildAleanPacket(totalPrice: number, nightsCount: number) {
    const offer = selectedOffer.value
    const dailyPrice = Math.trunc(totalPrice / nightsCount)
    if (offer?.packetName.trim()) {
      return {
        amount: 0,
        totalPrice,
        nightsCount,
        dailyPrice,
        placingName: offer.placingName,
        packetName: offer.packetName.trim(),
        packetId: offer.packetId,
        roomPlacingId: offer.roomPlacingId,
        available: null,
        confirmRequired: false,
        hotelOptionSpecial: null,
        services: [],
        mealServices: []
      }
    }

    const packetName = manualPacketName.value.trim()
    const placingName = manualPlacingName.value.trim()
    if (!packetName && !placingName)
      return null

    return {
      amount: 0,
      totalPrice,
      nightsCount,
      dailyPrice,
      placingName: placingName || 'Не указано',
      packetName: packetName || 'Не указан',
      packetId: '',
      roomPlacingId: '',
      available: null,
      confirmRequired: false,
      hotelOptionSpecial: null,
      services: [],
      mealServices: []
    }
  }

  async function submitBooking() {
    submitError.value = validateBeforeSave()
    if (submitError.value)
      return

    const dates = stayApiDates()
    const totalPrice = effectiveTotal.value
    const prepay = effectivePrepay.value
    const nightsCount = stayNights.value
    if (!dates || totalPrice == null || prepay == null || listingId.value == null)
      return

    const dto: BookingCreateDTO = {
      checkIn: dates.checkIn as unknown as Date,
      checkOut: dates.checkOut as unknown as Date,
      adults: peopleCount.value.adults,
      childrens: peopleCount.value.childrenAges.length || peopleCount.value.children,
      childrenAges: peopleCount.value.childrenAges,
      isUserCreated: false,
      userName: guestForm.value.userName.trim(),
      userSurname: guestForm.value.userSurname.trim(),
      userPatronymic: guestForm.value.userPatronymic.trim() || null,
      userPhone: guestForm.value.userPhone.trim(),
      userEmail: guestForm.value.userEmail.trim(),
      comment: guestForm.value.comment,
      transfer: guestForm.value.transfer,
      transferComment: guestForm.value.transferComment,
      listingId: listingId.value,
      roomId: isAlean.value ? null : roomId.value,
      aleanRoomId: isAlean.value ? roomId.value : null,
      userId: guestForm.value.userId,
      totalPrice,
      prepay,
      nightsCount,
      status: guestForm.value.status,
      bonusApplied: false,
      bonusAppliedCount: 0,
      totalPriceWithBonus: totalPrice,
      prepayWithBonus: prepay,
      guests: isAlean.value
        ? guestForm.value.guests
        : [],
      aleanBookingPacket: isAlean.value
        ? buildAleanPacket(totalPrice, nightsCount)
        : null
    }

    try {
      submitPending.value = true
      submitError.value = ''
      if (isEdit.value && detail.value) {
        await ListingBookingApi.updateBooking(dto, detail.value.id)
      } else {
        await ListingBookingApi.createBooking(dto)
      }
      submitSuccess.value = true
    } catch (error) {
      submitError.value = readApiErrorMessage(error, 'Не удалось сохранить бронирование.')
    } finally {
      submitPending.value = false
    }
  }

  watch(selectedOfferKey, (offerKey) => {
    if (hydrating.value || !offerKey)
      return
    const offer = calculation.value?.offers.find(item => item.offerKey === offerKey)
    if (!offer)
      return
    preferredPacketName.value = offer.packetName
    preferredPlacingName.value = offer.placingName
    offerMissing.value = false
  })

  watch(
    () => [isAlean.value, peopleCount.value.adults, peopleCount.value.childrenAges.length] as const,
    () => {
      syncGuests()
    }
  )

  watch(roomId, (next, previous) => {
    if (hydrating.value || next === previous)
      return
    preferredPacketName.value = null
    preferredPlacingName.value = null
    offerMissing.value = false
  })

  watchCheckoutInput([bookingDates, peopleCount, roomId], () => {
    if (hydrating.value)
      return
    void loadQuote()
  })

  const route = useRoute()

  async function openListingFromQuery() {
    const listingId = Number.parseInt(String(route.query.listingId ?? ''), 10)
    if (!Number.isFinite(listingId) || listingId <= 0)
      return
    const sourceType = route.query.sourceType === 'ALEAN'
      ? 'ALEAN'
      : 'MANUAL'
    const cid = typeof route.query.cid === 'string'
      ? route.query.cid
      : null
    await selectListing({
      id: listingId,
      title: '',
      city: '',
      sourceType,
      cid
    })
  }

  watch(
    () => [
      toValue(mode),
      toValue(bookingId)
    ] as const,
    ([nextMode, nextId]) => {
      if (nextMode !== 'edit') {
        void openListingFromQuery()
        return
      }
      if (!nextId || !Number.isFinite(nextId)) {
        pageError.value = 'Некорректный номер брони.'
        return
      }
      void loadBooking(nextId)
    },
    { immediate: true }
  )

  return {
    pageLoading,
    pageError,
    listingLoading,
    listingError,
    isEdit,
    isAlean,
    hasRooms,
    objectTitle,
    objectAddress,
    pageTitle,
    pageLabel,
    bookingDates,
    peopleCount,
    dateModalOpen,
    rooms,
    roomId,
    selectedRoom,
    summaryImage,
    calculation,
    selectedOfferKey,
    selectedOffer,
    offerMissing,
    offersLoading,
    offersError,
    priceLoading,
    priceError,
    calculatedPrice,
    customTotal,
    customPrepay,
    manualPacketName,
    manualPlacingName,
    effectiveTotal,
    effectivePrepay,
    effectiveDaily,
    stayNights,
    guestForm,
    chosenUserLabel,
    submitPending,
    submitError,
    submitSuccess,
    formatAccommodation,
    selectListing,
    clearListing,
    handleDateSave,
    onTotalInput,
    onPrepayInput,
    resetCustomPrices,
    applyUser,
    submitBooking,
    listingReady: computed(() => Boolean(listing.value || hotel.value))
  }
}
