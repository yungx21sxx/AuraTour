<script setup lang="ts">
import useSearch from "~/modules/Booking/composables/useSearch"
import { mdiArrowRight } from "@mdi/js"

const { popularCitiesWithPhoto } = useSearch()

const showListingCount = useShowListingCount()

function formatVariants(count: number) {
   const wordForms = ["вариант", "варианта", "вариантов"]
   let n = Math.abs(count) % 100
   const n1 = n % 10

   if (n > 10 && n < 20) return `${count} ${wordForms[2]}`
   if (n1 > 1 && n1 < 5) return `${count} ${wordForms[1]}`
   if (n1 === 1) return `${count} ${wordForms[0]}`
   return `${count} ${wordForms[2]}`
}
</script>

<template>
   <div class="wrapper">
      <section class="mt-10 mx-auto">
         <h2 class="text-center text-2xl md:text-3xl font-semibold text-primary mb-6">
            Популярные направления
         </h2>

         <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <div
                v-for="city of popularCitiesWithPhoto"
                :key="city.cityName"
                class="rounded-xl overflow-hidden relative"
            >
               <v-card
                   :to="`/search/city/${city.slug}`"
                   class="rounded-xl overflow-hidden"
               >
                  <v-img
                      :src="city.photo"
                      cover
                      class="rounded-xl img"
                  />
               </v-card>

               <h4 class="mt-2 text-center text-base md:text-lg text-secondary">
                  {{ city.cityName }}
               </h4>
            </div>
         </div>
      </section>
   </div>

</template>

<style scoped lang="scss">
   .img {
      height: 200px;

      @media screen and (max-width: 600px) {
         height: 170px;
      }
   }
</style>