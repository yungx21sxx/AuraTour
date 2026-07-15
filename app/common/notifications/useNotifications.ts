import { defineStore } from 'pinia';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export type NotificationInput = {
  title?: string;
  message: string;
  type?: NotificationType;
  timeout?: number;
};

type NotificationItem = {
  id: number;
  title: string | null;
  message: string;
  type: NotificationType;
  timeout: number;
};

export const useNotificationStore = defineStore('notificationStore', {
  state: () => ({
    current: null as NotificationItem | null,
    isVisible: false,
    queue: [] as NotificationItem[],
    nextId: 1,
  }),

  actions: {
    push(input: NotificationInput) {
      const item: NotificationItem = {
        id: this.nextId++,
        title: input.title?.trim() || null,
        message: input.message,
        type: input.type ?? 'info',
        timeout: input.timeout ?? (input.type === 'error' ? 5000 : 3200),
      };

      this.queue.push(item);

      if (!this.current) {
        this.showNext();
      }

      return item.id;
    },

    success(message: string, title?: string) {
      return this.push({
        title,
        message,
        type: 'success',
      });
    },

    error(message: string, title?: string) {
      return this.push({
        title,
        message,
        type: 'error',
      });
    },

    info(message: string, title?: string) {
      return this.push({
        title,
        message,
        type: 'info',
      });
    },

    warning(message: string, title?: string) {
      return this.push({
        title,
        message,
        type: 'warning',
      });
    },

    close() {
      this.handleVisibilityChange(false);
    },

    handleVisibilityChange(value: boolean) {
      if (value) {
        this.isVisible = true;
        return;
      }

      this.isVisible = false;
      this.current = null;
      this.showNext();
    },

    clear() {
      this.current = null;
      this.isVisible = false;
      this.queue = [];
    },

    showNext() {
      const nextItem = this.queue.shift() ?? null;
      this.current = nextItem;
      this.isVisible = Boolean(nextItem);
    },
  },
});
