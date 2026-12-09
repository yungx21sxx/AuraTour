import { Buffer } from 'node:buffer'
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import * as uuid from 'uuid'
import {
  ALEAN_PHOTO_PUBLIC_PREFIX,
  aleanPhotoPath,
  ensureAleanUploadDir
} from '#server/utils/media-storage'

sharp.concurrency(1)
sharp.cache(false)

const sharpOptions = {
  sequentialRead: true,
  limitInputPixels: 40_000_000
}

export async function writeAleanPhoto(fileBuffer: Uint8Array) {
  const fileName = `${uuid.v4()}.webp`
  ensureAleanUploadDir()
  const filePath = aleanPhotoPath(fileName)
  const probe = sharp(fileBuffer, sharpOptions)
  const meta = await probe.metadata()
  probe.destroy()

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
  const resized = sharp(fileBuffer, sharpOptions)

  if (resizeOptions)
    resized.resize(resizeOptions)

  const raw = await resized.raw().toBuffer({ resolveWithObject: true })
  resized.destroy()

  const maxBytes = 200 * 1024
  let quality = 80
  let output = Buffer.alloc(0)

  while (quality >= 30) {
    const pipeline = sharp(raw.data, { raw: raw.info })
    output = await pipeline.webp({ quality }).toBuffer()
    pipeline.destroy()

    if (output.length <= maxBytes)
      break

    quality -= 5
  }

  await writeFile(filePath, output)

  return ALEAN_PHOTO_PUBLIC_PREFIX + fileName
}
