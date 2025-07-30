interface IBookingModals {
    location: {
        isOpen: boolean;
    };
    date: {
        isOpen: boolean;
    };
}

export function useBookingUI() {
    const bookingModals = useState<IBookingModals>('booking-modals', () => ({
        location: {
            isOpen: false,
        },
        date: {
            isOpen: false,
        }
    }));

    const openLocationModal = () => {
        bookingModals.value.location.isOpen = true;
    };

    const closeLocationModal = () => {
        bookingModals.value.location.isOpen = false;
    };

    const openDateModal = () => {
        bookingModals.value.date.isOpen = true;
    };

    const closeDateModal = () => {
        bookingModals.value.date.isOpen = false;
    };

    const closeAllModals = () => {
        bookingModals.value.location.isOpen = false;
        bookingModals.value.date.isOpen = false;
    };

    // Computed properties for modal states
    const isLocationModalOpen = computed({
        get: () => bookingModals.value.location.isOpen,
        set: (value: boolean) => {
            bookingModals.value.location.isOpen = value;
        }
    });

    const isDateModalOpen = computed({
        get: () => bookingModals.value.date.isOpen,
        set: (value: boolean) => {
            bookingModals.value.date.isOpen = value;
        }
    });

    return {
        // State
        bookingModals: readonly(bookingModals),
        isLocationModalOpen,
        isDateModalOpen,
        
        // Actions
        openLocationModal,
        closeLocationModal,
        openDateModal,
        closeDateModal,
        closeAllModals,
    };
};