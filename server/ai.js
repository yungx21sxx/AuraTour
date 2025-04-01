// import YandexGptWriter from "yandex-gpt-writer";


// import { PrismaClient } from '@prisma/client'

// const prisma = new PrismaClient()
//
// const writer = new YandexGptWriter();
//
// // 2. Устанавливаем обязательные параметры
// writer.oauthToken = 'y0__xDrtPGWqveAAhjB3RMgyLKizxJf1DBxnlFAk2-FTzamr8zq_MM5Jw'; // Устанавливаем OAuth токен из переменной окружения
// writer.catalogId = 'b1g0rmg2arnukj43a9ee'; // Устанавливаем ID каталога из переменной окружения
// writer.modelUri = `gpt://b1g0rmg2arnukj43a9ee/yandexgpt-lite/rc`; // (Необязательно) или любая другая доступная модель

// 3. (Опционально) Настраиваем параметры завершения
// writer.setCompletionOptions({ temperature: 0.7, maxTokens: 10000 });
// // 4. Добавляем сообщения в контекст
// writer.addMessage({ role: "system", text: "Ты - полезный ассистент." });
// writer.addMessage({
// 	role: "user",
// 	text: "Напиши небольшое стихотворение о весне.",
// });

// Или устанавливаем сразу весь массив сообщений
// writer.setMessages([
// 	{ role: "system", text: `
// 		Я тебе скину описание объекта, а ты должен написать для него 10 реалистичных, разнообразных отзывов, выдавая данные в формате массива json, элменты которого должны быть такого типа
// 			{
//
// 				checkIn: Date,
// 				checkOut: Date
//
// 			userName: string;
// 			text: string
// 		}, только не используй переносов строки, чтобы я твой ответ сразу мог преобразовать через JSON.parse()`
// 	},
// 	{ role: "user", text: "Важно ☝️ Доп.место 1 т.р Новые комфортабельные номера класса «Люкс» с удобствами — кондиционер, душевая кабина, горячая/холодная вода круглосуточно, ТВ, Wi-Fi, 2 двухспальные кровати (с ортопедическим матрасом), потолки натяжные, шкаф, комод, прикроватная тумба, возможность одного дополнительного места.\n" +
// 			"Капитальная кухня общего пользования. Уборка номеров самостоятельно. Уборка придомовой территории и кухни — ежедневно. Прием гостей — круглый год.\n" +
// 			"Благоустроенная территория на улице:\n" +
// 			"бесплатная парковка на придомовой огражденной территории, бесплатный Wi-Fi, пальмы, много зелени, зонтики, кресла, летняя беседка для отдыха, мангал. Бассейн с подогревом\n" +
// 			"Номерной фонд — номера «Люкс»:\n" +
// 			"номер — 4-х местный\n" +
// 			"номера — 2-х местные\n" +
// 			"Дети до 5-ти лет — бесплатно. (на имеющихся кроватях)\n" +
// 			"Адрес: Абхазия, г. Гагра, ул. Демерджипа, дом 150 — элитная часть частного сектора города Гагра — район Фонтан — развитая инфраструктура; магазины, столовые, ж/д вокзал— 5−7 минут пешком; спокойный район, 800 метров до моря (10−13минут пешком), благоустроенный" },
// ]);

// 5. Запрашиваем ответ от YandexGPT
// try {
// 	const response = await writer.writeYandex();
//
// 	// console.log("Ответ YandexGPT:", JSON.parse(response.text));
// 	await fs.writeFile('data.json', response.text);
// } catch (error) {
// 	console.error("Произошла ошибка:", error);
// }

import YandexGptWriter from "yandex-gpt-writer";
import Jsonic  from "jsonic";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();


function generateReviewDates(existingDates = []) {
	const randomDays = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
	
	let checkIn;
	let checkOut;
	
	// 65% вероятность выбрать летние месяцы
	const isSummer = Math.random() < 0.40;
	let year = randomDays(2023, 2025);
	
	if (isSummer) {
		checkIn = new Date(year, randomDays(5, 7), randomDays(1, 28)); // Июнь-Август
	} else {
		checkIn = new Date(year, randomDays(0, 11), randomDays(1, 28)); // Любой месяц
	}
	
	// Дата выезда (от 3 до 21 дней после заезда)
	checkOut = new Date(checkIn);
	checkOut.setDate(checkIn.getDate() + randomDays(3, 16));
	
	// Проверка, чтобы дата заезда и выезда не была в будущем
	const today = new Date();
	if (checkIn > today || checkOut > today) {
		return generateReviewDates(existingDates); // Перегенерация если дата больше сегодняшней
	}
	
	// Проверка на пересечение с существующими датами
	for (let i = 0; i < existingDates.length; i++) {
		let { listingCheckIn, listingCheckOut } = existingDates[i];
		let existingCheckIn = new Date(listingCheckIn);
		let existingCheckOut = new Date(listingCheckOut);
		
		if (
			(checkIn >= existingCheckIn && checkIn <= existingCheckOut) ||
			(checkOut >= existingCheckIn && checkOut <= existingCheckOut) ||
			(checkIn <= existingCheckIn && checkOut >= existingCheckOut)
		) {
			return generateReviewDates(existingDates); // Перегенерация при пересечении
		}
	}
	
	// Дата создания отзыва (1–7 дней после выселения)
	const createdAt = new Date(checkOut);
	createdAt.setDate(checkOut.getDate() + randomDays(1, 7));
	
	return {
		listingCheckIn: checkIn.toISOString(),
		listingCheckOut: checkOut.toISOString(),
		createdAt: createdAt.toISOString(),
	};
}

// Функция для обработки промисов пачками

async function generateReviews() {
	try {
		console.log("Fetching listings from database...");
		const arrayOfListingsSetup = [
			{
				id : 271,
				count: 5,
			},
		]
		let listings = await prisma.listing.findMany({
			where: {
				id: { in: arrayOfListingsSetup.map(i => i.id) } // массив id, переданный в запрос
			},
			select: {
				id: true,
				title: true,
				description: true,
				statistics: true,
				createdAt: true,
				type: true,
			},
			orderBy: {
				createdAt: 'desc'
			},
		});
		
		console.log(listings)
		
		listings = listings.map(listing =>
			({...listing, reviewsCount: arrayOfListingsSetup.find(i => i.id === listing.id).count })
		)
		
		console.log(`Fetched ${listings.length} listings.`);
		
		const listingsWithStats = listings.map((listing) => {
			let totalViews = listing.statistics.reduce((acc, stat) => acc + stat.views, 0);
			return { ...listing, views: totalViews };
		});
		
		console.log("Generating review requests...");
		let errors = [];
		let validReviewsCount = 0;
		let counter = 0;
		
		// const filteredListings = listingsWithStats.filter(i => i.views > 0);
		
		for (const listing of listingsWithStats) {
			const writer = new YandexGptWriter();

			writer.oauthToken = 'y0__xDrtPGWqveAAhjB3RMgyLKizxJf1DBxnlFAk2-FTzamr8zq_MM5Jw';
			writer.catalogId = 'b1g0rmg2arnukj43a9ee';
			writer.modelUri = `gpt://b1g0rmg2arnukj43a9ee/yandexgpt/latest`;

			writer.setCompletionOptions({ temperature: 1, maxTokens: 1000000 });

			// let reviewCount = Math.max(1, Math.ceil(listing.views / 10));
			// if (reviewCount > 15) reviewCount = 15;

			const prompt = `Название: ${listing.title}; Тип: ${listing.type.name}; Описание: ${listing.description}`;
			const setup = `Ты - полезный ассистент, который генерирует отзывы, все они должны быть положительными. Я тебе скину описание название объекта, его тип и описание. Ты должен написать для него ${listing.reviewsCount} реалистичных, разнообразных отзывов, также не допускай тофтологий и прояви не много креатива.

                Отзывы должны быть разной длины (от 150 до 700 символов), выбирай ее произвольно чтобы часть отзывов была длинными, часть короткими . Не допускай повторений, . Выдавай данные в формате массива JSON строго такого типа: { userName: string, text: string }. В отзыве нельзя упоминать даты когда ты жил и сколько жил. Также userName - это только имя пользователя. Если будешь писать тип жилья то он должен быть в едиственном числе
            `;

			writer.setMessages([
				{ role: "system", text: setup },
				{ role: "user", text: prompt },
			]);

			try {
				console.log(`[${counter + 1}/${listingsWithStats.length}] Requesting reviews for listing ID: ${listing.id}...`);
				const response = await writer.writeYandex();
				console.log(response)
				let rawText = response.text.trim().replace(/^\uFEFF/, '').replace(/```/g, '');

				const reviews = Jsonic(rawText);
				const reviewsWithDates = reviews.map((review) => ({
					listingId: listing.id,
					rating: 5,
					isAdminCreated: true,
					...generateReviewDates(),
					userName: review.userName,
					text: review.text
				}));

				await prisma.review.createMany({ data: reviewsWithDates });
				validReviewsCount += reviews.length;
				counter++;

				// Пауза после каждых 9 обработанных элементов
				if (counter % 9 === 0 && counter !== listingsWithStats.length) {
					console.log('Пауза 5 секунд для соблюдения лимитов API...');
					await new Promise(resolve => setTimeout(resolve, 5000));
				}
			} catch (error) {
				console.error(`Error generating reviews for listing ID: ${listing.id}`, error);
				errors.push(listing.id);
				counter++;
			}
		}

		console.log(`Successfully generated ${validReviewsCount} reviews for ${counter - errors.length} listings.`);
		if (errors.length > 0) {
			console.warn("Failed listings:", errors);
		}
		
		return { success: counter - errors.length, errors };
	} catch (error) {
		console.error("Unexpected error in generateReviews:", error);
		return { success: 0, errors: ['global_error'] };
	}
}
// await prisma.review.deleteMany()
// await generateReviews()



const reviews = await prisma.review.findMany({
	where: {
		isAdminCreated: false
	}
})
console.log(reviews)
// for (let i = 0; i < 20; i++) {
// 	console.log(getRandomMultipleOf100())
// }
