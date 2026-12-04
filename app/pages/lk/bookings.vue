<script setup lang="ts">
import type { LkBookingCardItem } from '~/modules/Lk/components/LkBookingCard.vue'
import { SCOPES } from '#shared/auth/scopes'
import { apiFetch } from '~/common/api/client'
import { useAuthUser } from '~/common/auth/useAuthUser'
import LkPageHeader from '~/common/lk/LkPageHeader.vue'
import LkBookingCard from '~/modules/Lk/components/LkBookingCard.vue'

definePageMeta({
  layout: 'lk',
  requiredScopes: [SCOPES.AUTH]
})

const authUser = useAuthUser()

const { data: user } = await useAsyncData('user-full-info', () =>
  apiFetch<{ userBookings: LkBookingCardItem[] }>(`/api/users/${authUser.value?.id}/main-info`))

if (!user.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Пользователь не найден'
  })
}
</script>

<template>
  <section class="space-y-5">
    <LkPageHeader />

    <UAlert
      v-if="user.userBookings.length === 0"
      color="info"
      variant="subtle"
      description="Когда вы отправите заявку, бронь появится здесь."
    />

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <LkBookingCard v-for="booking in user.userBookings" :key="booking.id" :booking="booking" />
    </div>
  </section>
</template>
