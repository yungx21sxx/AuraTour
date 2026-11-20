import fs from 'fs';
import { prisma } from '#server/db/prisma';
import { photoPath } from '#server/utils/media-storage';

export default defineEventHandler(async (event) => {
  const photoId = getRouterParam(event, 'photoId');
  const deletedPhoto = await prisma.photo.delete({
    where: {
      id: parseInt(<string>photoId),
    },
  });
  const filePathFull = photoPath(deletedPhoto.urlFull);
  const filePathMin = photoPath(deletedPhoto.urlMin);
  if (!fs.existsSync(filePathFull) || !fs.existsSync(filePathMin)) {
    return { status: 500 };
  }
  fs.rmSync(filePathFull);
  fs.rmSync(filePathMin);

  return deletedPhoto;
});
