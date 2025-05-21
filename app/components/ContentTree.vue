<template>
    <div class="">
      <div v-for="item in list" :key="item.CID" class="list-element grid grid-cols-1 md:grid-cols-2 gap-2 py-4 ">
        <span class="text-sm text-gray-500">{{ item.Name }}</span>
        <ul class="list-disc text-base text-gray-900 font-medium ml-4">
          <li v-for="sub in item.ContentList" :key="sub.CID" v-html="sub.Name"></li>
        </ul>
      </div>
    </div>
  </template>

<script setup lang="ts">
import type {ContentTreeType} from "#shared/types/response/alean.response";
defineProps<{ list: ContentTreeType[] }>();
</script>

<style scoped>
    .list-element {
        border-bottom: 1px solid #e5e7eb;
    }
</style>