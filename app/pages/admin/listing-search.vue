<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import { mdiMagnify } from '@mdi/js';
  import { H3Error } from 'h3';
  import { ref } from 'vue';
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
      const { href } = await $fetch<{ href: string }>(`/api/listing/${listingId.value}/redirect`);
      await navigateTo(href, {
        open: {
          target: '_blank',
        },
      });
    } catch (e: unknown) {
      if (e instanceof H3Error) {
        alert(
          typeof e.data === 'object' && e.data && 'message' in e.data
            ? String(e.data.message)
            : e.message,
        );
      }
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
