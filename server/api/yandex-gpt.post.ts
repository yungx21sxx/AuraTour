import { defineEventHandler, createError } from "h3";

export default defineEventHandler(async (event) => {
    const config = useRuntimeConfig();
    const oauthToken = 'y0__xDrtPGWqveAAhjB3RMgyLKizxJf1DBxnlFAk2-FTzamr8zq_MM5Jw'; // Храни в .env
    const catalogId = 'b1g0rmg2arnukj43a9ee';
    const modelUri = `gpt://b1g0rmg2arnukj43a9ee/yandexgpt/rc`;

    if (!oauthToken || !catalogId) {
        throw createError({ statusCode: 500, statusMessage: "Отсутствуют переменные окружения" });
    }

    try {
        // Получаем IAM токен
        const { iamToken } = await $fetch("https://iam.api.cloud.yandex.net/iam/v1/tokens", {
            method: "POST",
            body: { yandexPassportOauthToken: oauthToken },
        });

        if (!iamToken) {
            throw createError({ statusCode: 500, statusMessage: "Не удалось получить IAM токен" });
        }

        // Получаем тело запроса от клиента
        const body = await readBody(event);

        // Формируем запрос к YandexGPT
        const response = await $fetch("https://llm.api.cloud.yandex.net/foundationModels/v1/completion", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${iamToken}`,
            },
            body: {
                modelUri,
                completionOptions: {
                    stream: false,
                    temperature: 1,
                    maxTokens: 4000,
                },
                messages: body.messages || [],
            },
        });

        let rawText = response?.result?.alternatives?.[0]?.message?.text;
        if (!rawText) {
            return  createError({ statusCode: 500, statusMessage: "Ошибка при работе с YandexGPT" });
        }
        rawText = rawText.trim().replace(/^\uFEFF/, ''); // Удаляем BOM символы, если есть
        rawText = rawText.replace(/```/g, '');
        // Преобразуем в JSON
        const reviews = JSON.parse(rawText);

        return { reviews };
    } catch (error) {
        console.error("Ошибка при работе с YandexGPT:", error);
        throw createError({ statusCode: 500, statusMessage: "Ошибка при работе с YandexGPT" });
    }
});