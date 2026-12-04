import type { MultiPartData } from 'h3'
import type { PhotoUploadResponse } from '#shared/types/response/listing-update-data.response'
import heicConvert from 'heic-convert'
import sharp from 'sharp'
import * as uuid from 'uuid'
import { prisma } from '#server/db/prisma'
import { ensureUploadDir, PHOTO_PUBLIC_PREFIX, photoPath } from '#server/utils/media-storage'

function createFileUrl() {
  const photoHash = uuid.v4()
  const fileNameFull = `${photoHash}.webp`
  const fileNameMin = `${photoHash}-min.webp`
  ensureUploadDir()

  return {
    urlMin: PHOTO_PUBLIC_PREFIX + fileNameMin,
    urlFull: PHOTO_PUBLIC_PREFIX + fileNameFull,
    filePathFull: photoPath(fileNameFull),
    filePathMin: photoPath(fileNameMin)
  }
}

export async function writePhoto(file: MultiPartData): Promise<PhotoUploadResponse | null> {
  const { urlMin, urlFull, filePathFull, filePathMin } = createFileUrl()

  try {
    let fileBuffer: Uint8Array<ArrayBufferLike>
    const fileExtension = file.filename?.split('.').pop()?.toLowerCase()

    if (fileExtension === 'heic') {
      fileBuffer = await heicConvert({
        buffer: file.data,
        format: 'JPEG'
      })
    } else {
      fileBuffer = file.data
    }
    const image = sharp(fileBuffer)
    const { width, height } = await image.metadata()

    if (!width || !height)
      return null

    const isPortrait = height > width
    let resizeOptions: { width?: number, height?: number, fit: 'inside' } | null

    if (isPortrait) {
      resizeOptions = height > 1080
        ? { height: 1080, fit: 'inside' }
        : null
    } else {
      resizeOptions = width > 1920
        ? { width: 1920, fit: 'inside' }
        : null
    }

    if (resizeOptions) {
      await image.resize(resizeOptions).webp({ quality: 80 }).toFile(filePathFull)
    } else {
      await image.webp({ quality: 80 }).toFile(filePathFull)
    }
    await image
      .resize({ width: 500, height: 500, fit: 'cover' })
      .webp({ quality: 70 })
      .toFile(filePathMin)

    const photo = await prisma.photo.create({
      data: {
        urlFull,
        urlMin
      }
    })

    return {
      photoId: photo.id,
      urlMin
    }
  } catch (e: unknown) {
    console.log(e)
    throw new Error('Ошибка загрузки фотки')
  }
}
