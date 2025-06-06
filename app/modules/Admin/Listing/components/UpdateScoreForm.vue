<template>
   <v-card class="pa-6" max-width="480" elevation="2">
      <v-card-title class="text-h6 mb-4">
         Редактирование рейтинга
      </v-card-title>

      <v-list density="compact" lines="one" class="mb-4">
         <v-list-item>
            <v-list-item-subtitle  class="mb-2">
               <v-icon :icon="mdiStar" class="mr-2" /> Текущий рейтинг:
            </v-list-item-subtitle>
            <v-list-item-title>{{ mainListingData.score }}</v-list-item-title>
         </v-list-item>


         <v-list-item>
            <v-list-item-subtitle class="mb-2">
               <v-icon :icon="mdiArrowUpBold" class="mr-2" /> Максимальный рейтинг:
            </v-list-item-subtitle>
            <v-list-item-title>{{ mainListingData.highestScore }}</v-list-item-title>
         </v-list-item>

         <v-list-item>
            <v-list-item-subtitle  class="mb-2">
               <v-icon :icon="mdiArrowDownBold" class="mr-2" /> Минимальный рейтинг:
            </v-list-item-subtitle>
            <v-list-item-title>{{ mainListingData.lowestScore }}</v-list-item-title>
         </v-list-item>

         <v-list-item v-if="position !== null">
            <v-list-item-subtitle  class="mb-2">
               <v-icon :icon="mdiListBox" class="mr-2" /> Позиция в каталоге:
            </v-list-item-subtitle>
            <v-list-item-title>{{ position.globalPosition }}</v-list-item-title>
         </v-list-item>
         <v-list-item v-if="position !== null">
            <v-list-item-subtitle  class="mb-2">
               <v-icon :icon="mdiListBox" class="mr-2" /> Позиция в городе:
            </v-list-item-subtitle>
            <v-list-item-title>{{ position.cityPosition }}</v-list-item-title>
         </v-list-item>
      </v-list>

      <v-text-field
          v-model.number="score"
          label="Новый рейтинг"
          type="number"
          min="700"
          max="1200"
          :loading="loading"
          variant="outlined"
          density="comfortable"
          hide-details
          class="mb-4"
          @input="onScoreInput"
      />

      <v-btn
          color="primary"
          variant="flat"
          block
          :loading="saving"
          :disabled="score === null"
          @click="saveScore"
      >
         Сохранить
      </v-btn>

      <v-snackbar v-model="snackbar" color="success" timeout="2500">
         Рейтинг успешно обновлён
      </v-snackbar>
   </v-card>
</template>

<script setup lang="ts">
import {useRoute} from 'vue-router'
import {onMounted, ref} from 'vue'
import useListing from '~/modules/Listing/composables/useListing'
import {mdiArrowDownBold, mdiArrowUpBold, mdiListBox, mdiStar} from "@mdi/js";

const { mainListingData } = useListing()
const route = useRoute()


interface Position {
   globalPosition: number,
   cityPosition: number,
}

const score = ref<number | null>(mainListingData.value.score)
const position = ref<Position | null>(null)
const loading = ref(false)
const saving = ref(false)
const snackbar = ref(false)

const fetchPosition = async () => {
   if (score.value == null) return

   loading.value = true
   try {
      position.value = await $fetch(`/api/listing/${mainListingData.value.id}/listing-position`, {
         method: 'POST',
         body: {score: score.value},
      })
   } catch (e) {
      console.error('Ошибка при получении позиции:', e)
      position.value = null
   } finally {
      loading.value = false
   }
}

const onScoreInput = () => {
   fetchPosition()
}

onMounted(fetchPosition)

const saveScore = async () => {
   if (score.value == null) return

   saving.value = true
   try {
      await $fetch(`/api/listing/${mainListingData.value.id}/update-score`, {
         method: 'POST',
         body: { score: score.value },
      })
      snackbar.value = true
   } catch (e) {
      console.error('Ошибка при сохранении рейтинга:', e)
   } finally {
      saving.value = false
   }
}
</script>