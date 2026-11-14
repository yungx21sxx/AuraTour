<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import { mdiMagnify } from '@mdi/js';
  import { ref } from 'vue';
  import { apiFetch, readApiErrorMessage } from '~/common/api/client';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  const listingId = ref<null | number>(null);
  const formRef = ref();

  const sendRedirect = async () => {
    if (formRef.value) {
      const { valid } = await formRef.value.validate();
      if (!valid) {
        return;
      }
    } else {
      console.error('Form ref is not defined');
      return;
    }
    try {
      const { href } = await apiFetch<{ href: string }>(`/api/listing/${listingId.value}/redirect`);
      await navigateTo(href, {
        open: {
          target: '_blank',
        },
      });
    } catch (error: unknown) {
      alert(readApiErrorMessage(error, 'Не удалось открыть объект'));
    }
  };
</script>

<template>
  <h2 class="pa-4">Поиск объектов по ID</h2>
  <v-form ref="formRef" class="d-flex mt-2 ga-4 pl-4 pr-4" @submit.prevent="sendRedirect">
    <v-text-field
      v-model.number="listingId"
      type="number"
      :rules="[(v: string) => !!v || 'Введите номер']"
      variant="outlined"
      required
      label="Номер объекта"
    />
    <BtnPrimary :prepend-icon="mdiMagnify" type="submit" height="56px">Найти</BtnPrimary>
  </v-form>
</template>

<style scoped lang="scss"></style>
