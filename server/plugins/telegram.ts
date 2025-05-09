
import { telegramService } from "~/server/service/telegram.service"

export default defineNitroPlugin(() => {
    telegramService.start().catch((err) => {
        console.error("Ошибка запуска Telegram-бота:", err)
    })
})