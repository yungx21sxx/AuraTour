import { AleanService } from '#server/service/alean.service';
import { prisma } from '#server/service/prisma.service';

const FOUR_HOURS = 4 * 60 * 60 * 1000;

export async function createNewAleanSession(signal?: AbortSignal) {
  const aleanService = new AleanService('');
  const newSessionId = await aleanService.login(signal);

  if (!newSessionId) {
    throw new Error('Не удалось авторизоваться в Alean');
  }

  await prisma.aleanSession.create({
    data: { sessionId: newSessionId },
  });

  return newSessionId;
}

export async function getAleanSessionId(signal?: AbortSignal) {
  const lastSession = await prisma.aleanSession.findFirst({
    orderBy: { createdAt: 'desc' },
  });

  let sessionId = lastSession?.sessionId;
  const needsNewSession = !lastSession || Date.now() - lastSession.createdAt.getTime() > FOUR_HOURS;

  if (needsNewSession) {
    sessionId = await createNewAleanSession(signal);
  }

  if (!sessionId) {
    throw new Error('Session error');
  }

  return sessionId;
}

export async function getAuthorizedAleanService(signal?: AbortSignal) {
  const sessionId = await getAleanSessionId(signal);
  const aleanService = new AleanService(sessionId);

  await aleanService.pingSession(sessionId, signal);

  return {
    sessionId,
    aleanService,
  };
}
