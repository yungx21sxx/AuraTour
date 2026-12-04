<script setup lang="ts">
</script>

<template>
  <div class="mx-auto max-w-[800px] overflow-x-auto p-4">
    <div class="flex gap-2 pb-2">
      <UCard class="card min-w-[220px] shrink-0">
        <NuxtIcon name="transfer" filled class="card__icon" />
        <p class="card__text">
          Трансферы <br>
          из Сочи
        </p>
        <UButton variant="link" color="primary" class="card__btn">
          Подробнее
          <UIcon name="i-lucide-chevron-right" class="size-[18px] ml-1" />
        </UButton>
      </UCard>
      <UCard class="card min-w-[220px] shrink-0">
        <NuxtIcon name="photo" filled class="card__icon" />
        <p class="card__text">
          Экскурсии
        </p>
        <UButton variant="link" color="primary" class="card__btn">
          Подробнее
          <UIcon name="i-lucide-chevron-right" class="size-[18px] ml-1" />
        </UButton>
      </UCard>
      <UCard class="card min-w-[220px] shrink-0">
        <NuxtIcon name="promo" filled class="card__icon" />
        <p class="card__text">
          Бонусная <br>
          программа
        </p>
        <UButton variant="link" color="primary" class="card__btn">
          Подробнее
          <UIcon name="i-lucide-chevron-right" class="size-[18px] ml-1" />
        </UButton>
      </UCard>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .card {
    text-align: center;

    padding: 8px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;

    &__text {
      font-size: 20px;
      margin-top: 8px;
      margin-bottom: 4px;
    }
  }
</style>
