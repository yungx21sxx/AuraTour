<script setup lang="ts">
  import { useNotificationStore } from '~/common/notifications/useNotifications';

  const notificationStore = useNotificationStore();
  const toast = useToast();

  const colorByType = {
    success: 'success',
    error: 'error',
    warning: 'warning',
    info: 'info',
  } as const;

  const iconByType = {
    success: 'i-lucide-circle-check',
    error: 'i-lucide-triangle-exclamation-point',
    warning: 'i-lucide-triangle-exclamation-point',
    info: 'i-lucide-info',
  } as const;

  let activeToastId = 0;

  watch(
    () => notificationStore.current,
    (current) => {
      if (!current || !notificationStore.isVisible) {
        return;
      }

      activeToastId = current.id;
      const duration = current.timeout;

      toast.add({
        id: `notification-${current.id}`,
        title: current.title ?? undefined,
        description: current.message,
        color: colorByType[current.type] ?? 'primary',
        duration,
        icon: iconByType[current.type] ?? 'i-lucide-info',
        close: true,
        'onUpdate:open'(open: boolean) {
          if (!open && notificationStore.current?.id === activeToastId) {
            notificationStore.close();
          }
        },
      });

      window.setTimeout(() => {
        if (notificationStore.current?.id === activeToastId && notificationStore.isVisible) {
          notificationStore.close();
        }
      }, duration);
    },
  );
</script>

<template />
