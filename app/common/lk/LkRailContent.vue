<script setup lang="ts">
import type { LkNavigationItem } from '~/common/lk/navigation'

defineProps<{
  accountItem?: LkNavigationItem
  navigationGroups: { id: string, title: string, items: LkNavigationItem[] }[]
  authUser: { avatar?: string | null, email?: string | null }
  accountName: string
  accountInitial: string
  roleLabel: string
  isItemActive: (to: string) => boolean
}>()
</script>

<template>
  <div class="lk-rail__body">
    <NuxtLink class="lk-brand" to="/lk/profile">
      <span class="lk-brand__name">AuraTour</span>
      <span class="lk-brand__note">Личный кабинет</span>
    </NuxtLink>

    <nav class="lk-nav" aria-label="Разделы кабинета">
      <NuxtLink
        v-if="accountItem"
        :aria-current="isItemActive(accountItem.to) ? 'page' : undefined"
        :class="{ 'is-active': isItemActive(accountItem.to) }"
        :to="accountItem.to"
        class="lk-link"
      >
        <UIcon :name="accountItem.icon" class="size-5 lk-link__icon" />
        <span class="lk-link__label">{{ accountItem.title }}</span>
      </NuxtLink>

      <div
        v-for="group in navigationGroups"
        :key="group.id"
        :aria-labelledby="`lk-group-${group.id}`"
        class="lk-group"
        role="group"
      >
        <p :id="`lk-group-${group.id}`" class="lk-group__title">
          {{ group.title }}
        </p>
        <NuxtLink
          v-for="item in group.items"
          :key="item.to"
          :aria-current="isItemActive(item.to) ? 'page' : undefined"
          :class="{ 'is-active': isItemActive(item.to) }"
          :to="item.to"
          class="lk-link"
        >
          <UIcon :name="item.icon" class="size-5 lk-link__icon" />
          <span class="lk-link__label">{{ item.title }}</span>
        </NuxtLink>
      </div>
    </nav>

    <div class="lk-rail__foot">
      <div class="lk-account" :title="authUser.email || undefined">
        <UAvatar
          v-if="authUser.avatar"
          :src="authUser.avatar"
          :alt="accountName"
          size="md"
          class="lk-account__avatar"
        />
        <UAvatar v-else :text="accountInitial" size="md" class="lk-account__avatar" />
        <div class="lk-account__text">
          <p class="lk-account__name">
            {{ accountName }}
          </p>
          <p class="lk-account__role">
            {{ roleLabel }}
          </p>
        </div>
      </div>

      <NuxtLink class="lk-exit" to="/">
        <UIcon name="i-lucide-house" class="size-[18px]" />
        Вернуться на сайт
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .lk-rail__body {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .lk-brand {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 22px 22px 14px;
    color: #1b1b21;
    text-decoration: none;
  }

  .lk-brand:focus-visible {
    outline: 2px solid var(--primary-700);
    outline-offset: -2px;
  }

  .lk-brand__name {
    font-size: 18px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.03em;
    color: var(--primary-700);
  }

  .lk-brand__note {
    font-size: 13px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .lk-nav {
    flex: 1;
    min-height: 0;
    padding: 4px 12px 16px 0;
    overflow-y: auto;
  }

  .lk-group {
    margin-top: 18px;
  }

  .lk-group__title {
    margin: 0 0 6px;
    padding: 0 12px 0 22px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--primary-700);
  }

  .lk-link {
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

  .lk-link:hover {
    background: var(--primary-100);
    color: #1b1b21;
  }

  .lk-link:focus-visible {
    outline: 2px solid var(--primary-700);
    outline-offset: -2px;
  }

  .lk-link.is-active {
    background: var(--primary-100);
    color: var(--primary-700);
    box-shadow: inset 3px 0 0 var(--primary-700);
  }

  .lk-link__icon {
    flex: 0 0 auto;
    color: currentColor;
  }

  .lk-link__label {
    min-width: 0;
  }

  .lk-rail__foot {
    padding: 14px 16px 16px;
    border-top: 1px solid #e4e1e9;
  }

  .lk-account {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .lk-account__avatar {
    flex: 0 0 auto;
    background: var(--primary-700) !important;
    color: #ffffff !important;
    font-size: 14px;
    font-weight: 600;
  }

  .lk-account__text {
    min-width: 0;
  }

  .lk-account__name,
  .lk-account__role {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .lk-account__name {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .lk-account__role {
    margin-top: 1px;
    font-size: 12px;
    line-height: 1.35;
    color: #1b1b21;
  }

  .lk-exit {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 36px;
    margin-top: 12px;
    padding: 6px 8px;
    border-radius: 10px;
    color: var(--primary-700);
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
  }

  .lk-exit:hover {
    background: var(--primary-100);
    color: var(--primary-700);
  }

  .lk-exit:focus-visible {
    outline: 2px solid var(--primary-700);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .lk-link {
      transition: none;
    }
  }
</style>
