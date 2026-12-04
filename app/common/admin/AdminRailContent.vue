<script setup lang="ts">
import type { AdminNavigationItem } from '~/common/admin/navigation'

defineProps<{
  overviewItems: AdminNavigationItem[]
  navigationGroups: { id: string, title: string, items: AdminNavigationItem[] }[]
  authUser: { avatar?: string | null, email?: string | null }
  operatorName: string
  operatorInitial: string
  roleLabel: string
  isItemActive: (to: string) => boolean
}>()
</script>

<template>
  <div class="admin-rail__body">
    <NuxtLink class="admin-brand" to="/admin">
      <span class="admin-brand__name">AuraTour</span>
      <span class="admin-brand__note">Для сотрудников</span>
    </NuxtLink>

    <nav class="admin-nav" aria-label="Разделы панели">
      <NuxtLink
        v-for="item in overviewItems"
        :key="item.to"
        :aria-current="isItemActive(item.to) ? 'page' : undefined"
        :class="{ 'is-active': isItemActive(item.to) }"
        :to="item.to"
        class="admin-link"
      >
        <UIcon :name="item.icon" class="size-5 admin-link__icon" />
        <span class="admin-link__label">{{ item.title }}</span>
      </NuxtLink>

      <div
        v-for="group in navigationGroups"
        :key="group.id"
        :aria-labelledby="`admin-group-${group.id}`"
        class="admin-group"
        role="group"
      >
        <p :id="`admin-group-${group.id}`" class="admin-group__title">
          {{ group.title }}
        </p>
        <NuxtLink
          v-for="item in group.items"
          :key="item.to"
          :aria-current="isItemActive(item.to) ? 'page' : undefined"
          :class="{ 'is-active': isItemActive(item.to) }"
          :to="item.to"
          class="admin-link"
        >
          <UIcon :name="item.icon" class="size-5 admin-link__icon" />
          <span class="admin-link__label">{{ item.title }}</span>
        </NuxtLink>
      </div>
    </nav>

    <div class="admin-rail__foot">
      <div class="admin-operator" :title="authUser.email || undefined">
        <UAvatar
          v-if="authUser.avatar"
          :src="authUser.avatar"
          :alt="operatorName"
          size="md"
          class="admin-operator__avatar"
        />
        <UAvatar v-else :text="operatorInitial" size="md" class="admin-operator__avatar" />
        <div class="admin-operator__text">
          <p class="admin-operator__name">
            {{ operatorName }}
          </p>
          <p class="admin-operator__role">
            {{ roleLabel }}
          </p>
        </div>
      </div>

      <NuxtLink class="admin-exit" to="/">
        <UIcon name="i-lucide-house" class="size-[18px]" />
        Открыть сайт
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .admin-rail__body {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .admin-brand {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 22px 22px 14px;
    color: #1b1b21;
    text-decoration: none;
  }

  .admin-brand:focus-visible {
    outline: 2px solid var(--primary-700);
    outline-offset: -2px;
  }

  .admin-brand__name {
    font-size: 18px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.03em;
    color: var(--primary-700);
  }

  .admin-brand__note {
    font-size: 13px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .admin-nav {
    flex: 1;
    min-height: 0;
    padding: 4px 12px 16px 0;
    overflow-y: auto;
  }

  .admin-group {
    margin-top: 18px;
  }

  .admin-group__title {
    margin: 0 0 6px;
    padding: 0 12px 0 22px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--primary-700);
  }

  .admin-link {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    margin: 2px 0;
    padding: 8px 12px 8px 22px;
    border-radius: 0 12px 12px 0;
    color: #1b1b21;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.35;
    text-decoration: none;
    transition: background-color 120ms ease;
  }

  .admin-link:hover {
    background: var(--primary-100);
    color: #1b1b21;
  }

  .admin-link:focus-visible {
    outline: 2px solid var(--primary-700);
    outline-offset: -2px;
  }

  .admin-link.is-active {
    background: var(--primary-100);
    color: var(--primary-700);
    box-shadow: inset 3px 0 0 var(--primary-700);
  }

  .admin-link__icon {
    flex: 0 0 auto;
    color: currentColor;
  }

  .admin-link__label {
    min-width: 0;
  }

  .admin-rail__foot {
    padding: 14px 16px 16px;
    border-top: 1px solid #e4e1e9;
  }

  .admin-operator {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .admin-operator__avatar {
    flex: 0 0 auto;
    background: var(--primary-700) !important;
    color: #ffffff !important;
    font-size: 14px;
    font-weight: 600;
  }

  .admin-operator__text {
    min-width: 0;
  }

  .admin-operator__name,
  .admin-operator__role {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .admin-operator__name {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .admin-operator__role {
    margin-top: 1px;
    font-size: 12px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .admin-exit {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 36px;
    margin-top: 12px;
    padding: 6px 8px;
    border-radius: 10px;
    color: var(--primary-700);
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
  }

  .admin-exit:hover {
    background: var(--primary-100);
    color: var(--primary-700);
  }

  .admin-exit:focus-visible {
    outline: 2px solid var(--primary-700);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .admin-link {
      transition: none;
    }
  }
</style>
