<template>
	<NuxtLoadingIndicator color="#7059FF"/>
	<NuxtLayout>
		<NuxtPage/>
		<AuthModal/>
		<BurgerMenuModal/>
		<LandLordInfoModal/>
	</NuxtLayout>
</template>


<style lang="scss">
    @import "/assets/scss/main";
    @import "/assets/scss/icons";
</style>
<script setup lang="ts">
import 'v-calendar/style.css';
import AuthModal from "~/modules/Auth/components/AuthModal.vue";
import BurgerMenuModal from "~/modules/Menu/components/BurgerMenuModal.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import LandLordInfoModal from "~/modules/Common/LandLordInfoModal.vue";

const {loadSearchData} = useSearch()
	
	await loadSearchData();


onMounted(async () => {
	try {
		// const response = await $fetch('https://llm.api.cloud.yandex.net/foundationModels/v1/completion', {
		// 	method: "POST",
		// 	headers: {
		// 		"Content-Type": "application/json",
		// 		"Authorization": `Bearer y0__xDrtPGWqveAAhjB3RMgyLKizxJf1DBxnlFAk2-FTzamr8zq_MM5Jw`,
		// 		"x-folder-id": "b1g0rmg2arnukj43a9ee" // Добавил заголовок x-folder-id
		// 	},
		// 	body: {
		// 		"modelUri": "gpt://b1g0rmg2arnukj43a9ee/yandexgpt-lite/rc",
		// 		"completionOptions": {
		// 			"maxTokens": 500, // Исправил значение maxTokens
		// 			"temperature": 0.3 // Исправил значение temperature
		// 		},
		// 		"messages": [
		// 			{
		// 				"role": "system",
		// 				"text": ""
		// 			},
		// 			{
		// 				"role": "user",
		// 				"text": "Придумай 5 названий для нового смартфона от производителя Тolk. Объясни свои идеи. Напиши ответ в JSON с полями name и description."
		// 			}
		// 		]
		// 	}
		// });
		// console.log(response)
		const response = await $fetch("/api/yandex-gpt", {
			method: "POST",
			body: {
				messages: [
					{
						role: "system", text: `
		Я тебе скину описание объекта, а ты должен написать для него 10 реалистичных, разнообразных отзывов, прояви немного креатива, ты не должен допускать тофтологий, одзывы должны быть разной длины от 100 - 500 символов, выдавая данные в формате массива json, элменты которого должны быть такого типа
			{
			dates: {
				checkIn: Date,
				checkOut: Date
			},
			userName: string;
			text: string
		}, только не используй переносов строки, чтобы я твой ответ сразу мог преобразовать через JSON.parse()`
					},
					{
						role: "user",
						text: "Важно ☝️ Доп.место 1 т.р Новые комфортабельные номера класса «Люкс» с удобствами — кондиционер, душевая кабина, горячая/холодная вода круглосуточно, ТВ, Wi-Fi, 2 двухспальные кровати (с ортопедическим матрасом), потолки натяжные, шкаф, комод, прикроватная тумба, возможность одного дополнительного места.\n" +
							"Капитальная кухня общего пользования. Уборка номеров самостоятельно. Уборка придомовой территории и кухни — ежедневно. Прием гостей — круглый год.\n" +
							"Благоустроенная территория на улице:\n" +
							"бесплатная парковка на придомовой огражденной территории, бесплатный Wi-Fi, пальмы, много зелени, зонтики, кресла, летняя беседка для отдыха, мангал. Бассейн с подогревом\n" +
							"Номерной фонд — номера «Люкс»:\n" +
							"номер — 4-х местный\n" +
							"номера — 2-х местные\n" +
							"Дети до 5-ти лет — бесплатно. (на имеющихся кроватях)\n" +
							"Адрес: Абхазия, г. Гагра, ул. Демерджипа, дом 150 — элитная часть частного сектора города Гагра — район Фонтан — развитая инфраструктура; магазины, столовые, ж/д вокзал— 5−7 минут пешком; спокойный район, 800 метров до моря (10−13минут пешком), благоустроенный",
						
					},
					
				],
				// end of the list of possible fields
				
			},
		});
		
		console.log(response);
	} catch (e) {
		console.log(e.code)
	}
	
})
	
</script>