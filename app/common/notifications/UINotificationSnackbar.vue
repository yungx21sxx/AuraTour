<script setup lang="ts">
  import { mdiAlert, mdiAlertCircleCheck, mdiInformation, mdiClose } from '@mdi/js';
  import { computed } from 'vue';

  import { useNotificationStore } from '~/common/notifications/useNotifications';

  const notificationStore = useNotificationStore();

  const snackbarModel = computed({
    get: () => notificationStore.isVisible,
    set: (value: boolean) => notificationStore.handleVisibilityChange(value),
  });

  const currentNotification = computed(() => notificationStore.current);

  const notificationColor = computed(() => {
    switch (currentNotification.value?.type) {
      case 'success':
        return 'success';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      default:
        return 'primary';
    }
  });

  const notificationIcon = computed(() => {
    switch (currentNotification.value?.type) {
      case 'success':
        return mdiAlertCircleCheck;
      case 'error':
        return mdiAlert;
      case 'warning':
        return mdiAlert;
      default:
        return mdiInformation;
    }
  });
</script>

<template>
  <v-snackbar
    v-if="currentNotification"
    v-model="snackbarModel"
    :color="notificationColor"
    :timeout="currentNotification.timeout"
    location="bottom end"
    max-width="420"
    rounded="xl"
    :prepend-icon="notificationIcon"
    :title="currentNotification.title ?? undefined"
    :text="currentNotification.message"
    class="px-2"
  >
    <template #actions>
      <v-icon-btn
        :icon="mdiClose"
        size="x-small"
        variant="text"
        color="on-surface"
        @click="notificationStore.close()"
      >
      </v-icon-btn>
    </template>
  </v-snackbar>
</template>
