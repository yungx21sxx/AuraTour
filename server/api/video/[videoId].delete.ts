import fs from 'fs';
import { prisma } from '#server/db/prisma';
import { videoPath } from '#server/utils/media-storage';

export default defineEventHandler(async (event) => {
  const videoId = getRouterParam(event, 'videoId');
  const deletedVideo = await prisma.video.delete({
    where: {
      id: parseInt(<string>videoId),
    },
  });
  const filePath = videoPath(deletedVideo.url);
  if (!fs.existsSync(filePath)) {
    return createError({
      statusCode: 404,
      message: 'Видео не найдено',
    });
  }
  fs.rmSync(filePath);

  return deletedVideo;
});
