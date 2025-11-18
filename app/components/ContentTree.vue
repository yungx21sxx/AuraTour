<template>
  <div class="">
    <div
      v-for="item in list"
      :key="item.CID"
      class="list-element grid grid-cols-1 md:grid-cols-2 gap-2 py-4 border-0 border-solid border-b border-md3-outlineVariant"
    >
      <span class="text-sm text-md3-onSurfaceVariant">{{ item.Name }}</span>
      <ul class="list-disc text-base text-md3-onSurface font-medium ml-4">
        <li v-for="sub in item.ContentList" :key="sub.CID" v-html="sub.Name"></li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { ContentTreeType } from '#shared/types/response/alean.response';
  defineProps<{ list: ContentTreeType[] }>();
</script>

<style scoped></style>
