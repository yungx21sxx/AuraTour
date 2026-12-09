import sharp from 'sharp'
import * as uuid from 'uuid'
import {
  ALEAN_PHOTO_PUBLIC_PREFIX,
  aleanPhotoPath,
  ensureAleanUploadDir
} from '#server/utils/media-storage'

export async function writeAleanPhoto(fileBuffer: Uint8Array) {
  const fileName = `${uuid.v4()}.webp`
  ensureAleanUploadDir()
  const filePath = aleanPhotoPath(fileName)
  const image = sharp(fileBuffer)
  const meta = await image.metadata()

  if (!meta.width || !meta.height)
    return null

  const isPortrait = meta.height > meta.width
  const resizeOptions = isPortrait
    ? (meta.height > 1080
        ? { height: 1080, fit: 'inside' as const }
        : null)
    : (meta.width > 1920
        ? { width: 1920, fit: 'inside' as const }
        : null)

  if (resizeOptions)
    await image.resize(resizeOptions).webp({ quality: 80 }).toFile(filePath)
  else
    await image.webp({ quality: 80 }).toFile(filePath)

  return ALEAN_PHOTO_PUBLIC_PREFIX + fileName
}
