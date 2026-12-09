import { Buffer } from 'node:buffer'
import { writeFile } from 'node:fs/promises'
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
  const maxBytes = 200 * 1024
  let quality = 80
  let output = Buffer.alloc(0)

  while (quality >= 30) {
    let pipeline = sharp(fileBuffer)

    if (resizeOptions)
      pipeline = pipeline.resize(resizeOptions)

    output = await pipeline.webp({ quality }).toBuffer()

    if (output.length <= maxBytes)
      break

    quality -= 5
  }

  await writeFile(filePath, output)

  return ALEAN_PHOTO_PUBLIC_PREFIX + fileName
}
