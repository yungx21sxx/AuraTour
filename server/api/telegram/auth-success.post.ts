import { defineEventHandler, readBody } from "h3"
import { telegramService } from "~/server/service/telegram.service"
import {prisma} from "~/server/service/prisma.service";

export default defineEventHandler(async (event) => {
    const body = await readBody<{ telegramId: number }>(event)

    const user = event.context.user;

    if (!user) {
        throw createError({ statusCode: 401, message: 'Пользователь не авторизован' });
    }

    const userFromDb = await prisma.user.findUnique({
        where: {
            id: user.id
        }
    })

    if (!userFromDb) {
        throw createError({ statusCode: 404, message: 'Пользователь не найден' });
    }

    await prisma.user.update({
        where: {
            id: user.id
        },
        data: {
            telegramId: body.telegramId
        }
    })

    await telegramService.notifyUserAuthSuccess(body.telegramId)
    return { success: true }
})