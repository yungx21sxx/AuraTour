<script setup lang="ts">
import useFavorites from "~/components/pages/Favorites/useFavorites";
import useListing from "~/modules/Listing/composables/useListing";
import useListingBooking from "~/modules/Listing/composables/useListingBooking";
import {
    mdiHeartOutline,
    mdiHeart,
    mdiMapMarkerOutline,
    mdiWaves,
    mdiShareVariant,
    mdiClock,
} from "@mdi/js";
import AncorsMenu from "~/modules/Listing/components/ListingPage/Menu/AncorsMenu.vue";
import { useAuthUser } from "~/modules/Auth/composables/useAuthUser";
import auth from "~/plugins/auth";
import { format } from "date-fns";
import GoBackButton from "~/modules/Common/UI/GoBackButton.vue";

const { listing, aleanListing, listingSourceType, mainListingData } =
    useListing();
const { dateModal } = useListingBooking();
const { addToFavorites, removeFromFavorites, favoriteListingIDs } =
    useFavorites();
const inFavorite = computed(() => {
    return favoriteListingIDs.value.includes(mainListingData.value.id);
});

const { target = "page" } = defineProps<{
    target?: "page" | "modal";
}>();

const authUser = useAuthUser();

const { isMobile } = useDevice();
const breadcrumbs = computed(() => {
    const datesQuery =
        dateModal.value.checkIn && dateModal.value.checkOut
            ? `&checkIn=${format(new Date(dateModal.value.checkIn), "yyyy-MM-dd")}&checkOut=${format(new Date(dateModal.value.checkOut), "yyyy-MM-dd")}`
            : "";
    const citySlug =
        listingSourceType.value === "ALEAN"
            ? aleanListing.value?.city?.slug
            : listing.value?.city?.slug;
    const cityName =
        listingSourceType.value === "ALEAN"
            ? aleanListing.value?.city?.name
            : listing.value?.city?.name;

    if (!citySlug || !cityName) {
        return [
            {
                title: "Поиск",
                disabled: false,
                href: `/search?${datesQuery}`,
            },
        ];
    }

    return [
        {
            title: "Поиск",
            disabled: false,
            href: `/search?${datesQuery}`,
        },
        {
            title: cityName,
            disabled: false,
            href: `/search/city/${citySlug}?${datesQuery}`,
        },
    ];
});

async function copyToClipboard() {
    const listingLink =
        listingSourceType.value === "MANUAL"
            ? `https://aura-tour-abkhazia.ru/listing/${mainListingData.value.id}`
            : `https://aura-tour-abkhazia.ru/hotel/${mainListingData.value.CID}`;
    try {
        await navigator.clipboard.writeText(listingLink);
        alert("Ссылка скопирована в буфер обмена");
    } catch (err) {
        console.error("Ошибка при копировании: ", err);
    }
}

const headerData = computed(() => {
    const isManual = listingSourceType.value === "MANUAL";
    return {
        id: isManual ? listing.value?.id : aleanListing.value?.id,
        title: isManual ? listing.value?.title : aleanListing.value?.HotelName,
        city: isManual ? listing.value?.city : aleanListing.value?.city,
        address: isManual
            ? listing.value?.address
            : aleanListing.value?.address,
        createdAt: isManual
            ? listing.value?.createdAt
            : aleanListing.value?.createdAt,
    };
});

const seaDistance = computed(() => {
    const isManual = listingSourceType.value === "MANUAL";

    if (isManual && listing.value?.seaDistance) {
        return `${listing.value.seaDistance} м до моря`;
    } else if (!isManual && aleanListing.value?.DistanceList) {
        const seaItem = aleanListing.value.DistanceList.find((i) =>
            i.Name.toLowerCase().includes("мор"),
        );
        if (seaItem) {
            return `${seaItem.Distance} м до моря`;
        }
    }
    return null;
});
</script>

<template>
    <header class="header md:mb-8 md:mt-8 mt-6">
        <div class="header__top mb-2">
            <div class="flex flex-wrap gap-4 max-md:gap-6 items-center mb-4">
                <GoBackButton v-if="target === 'page'" />
                <v-breadcrumbs
                    class="text-md3-on-surfaceVariant"
                    :items="breadcrumbs"
                    style="margin-left: -2px"
                ></v-breadcrumbs>
            </div>

            <span v-show="!isMobile">Объект №{{ headerData.id }}</span>
        </div>

        <h1 class="header__title text-md3-primary">
            {{ headerData.title }}
        </h1>
        <v-chip
            class="mb-4"
            color="tertiary"
            variant="flat"
            v-if="authUser && authUser.role === 'ADMIN'"
            :prepend-icon="mdiClock"
        >
            Дата создания:
            {{
                new Date(headerData.createdAt).toLocaleDateString("ru-RU", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                })
            }}
        </v-chip>
        <div class="header__location">
            <div class="header__location-item">
                <v-icon :icon="mdiMapMarkerOutline" size="20px" />
                <span v-if="listingSourceType === 'MANUAL'"
                    >{{ headerData.city.name }}, {{ headerData.address }}</span
                >
                <span v-else>{{ headerData.address }}</span>
            </div>
            <div class="header__location-item" v-if="seaDistance">
                <v-icon :icon="mdiWaves" size="20px" />
                <span>{{ seaDistance }}</span>
            </div>
            <div
                style="display: flex; margin-left: -12px; margin-top: 16px"
                v-if="isMobile"
            >
                <v-btn
                    color="#6A6D81"
                    variant="text"
                    v-if="!inFavorite"
                    :prepend-icon="mdiHeartOutline"
                    @click="addToFavorites(headerData.id)"
                    >Сохранить</v-btn
                >
                <v-btn
                    color="#6A6D81"
                    variant="text"
                    v-else
                    :prepend-icon="mdiHeart"
                    @click="removeFromFavorites(headerData.id)"
                    >Сохранено</v-btn
                >
                <v-menu>
                    <template v-slot:activator="{ props }">
                        <v-btn
                            color="#6A6D81"
                            v-bind="props"
                            variant="text"
                            :prepend-icon="mdiShareVariant"
                            >Поделиться</v-btn
                        >
                    </template>
                    <v-list>
                        <v-list-item>
                            <v-btn @click="copyToClipboard"
                                >Скопировать ссылку</v-btn
                            >
                        </v-list-item>
                    </v-list>
                </v-menu>
            </div>
        </div>
        <AncorsMenu class="header__nav mt-4 max-md:mt-2" />
    </header>
</template>

<style scoped lang="scss">
.header {
    &__title {
        font-size: 32px;
        margin-bottom: 16px;
    }

    &__nav {
        margin-bottom: -20px;
    }

    &__location {
        display: flex;
        gap: 16px;

        &-item {
            display: flex;
            gap: 8px;
            align-items: center;
            @apply text-md3-onSurfaceVariant;
        }
    }

    &__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    &__city {
        margin-top: 8px;
        margin-bottom: 16px;
    }
    @media screen and (max-width: 630px) {
        padding-top: 8px !important;
        padding-bottom: 24px !important;
        &__title {
            margin-top: 16px;
            margin-bottom: 24px;
            font-size: 24px;
        }

        &__location {
            flex-direction: column;
        }
    }
}
</style>
