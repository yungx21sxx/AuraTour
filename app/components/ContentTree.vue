<template>
  <div>
    <div
      v-for="(item, index) in list"
      :key="`${item.Name}-${index}`"
      class="list-element grid grid-cols-1 gap-2 py-4 border-0 border-solid border-b border-md3-outlineVariant md:grid-cols-2"
    >
      <span class="text-sm text-md3-onSurfaceVariant">{{ item.Name }}</span>
      <ContentTreeBranch :items="item.ContentList ?? []" />
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { ContentTreeType } from '#shared/types/response/alean.response';
  import type { PropType, VNode } from 'vue';
  import { defineComponent, h } from 'vue';

  defineProps<{ list: ContentTreeType[] }>();

  const ContentTreeBranch = defineComponent({
    name: 'ContentTreeBranch',
    props: {
      items: {
        type: Array as PropType<ContentTreeType[]>,
        required: true,
      },
    },
    setup(props) {
      const renderItems = (items: ContentTreeType[]): VNode =>
        h(
          'ul',
          { class: 'content-tree-list list-disc ml-4 text-base text-md3-onSurface font-medium' },
          items.map((item, index) =>
            h('li', { key: `${item.Name}-${index}`, class: 'content-tree-list__item' }, [
              h('div', { innerHTML: item.Name }),
              item.ContentList?.length ? renderItems(item.ContentList) : null,
            ]),
          ),
        );

      return () => renderItems(props.items);
    },
  });
</script>

<style scoped lang="scss">
  :deep(.content-tree-list) {
    display: grid;
    gap: 8px;
  }

  :deep(.content-tree-list .content-tree-list) {
    margin-top: 8px;
  }
</style>
