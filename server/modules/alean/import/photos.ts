import { unlink } from 'node:fs/promises'
import { prisma } from '#server/db/prisma'
import { ALEAN_PHOTO_PUBLIC_PREFIX, aleanPhotoPath } from '#server/utils/media-storage'
import { getErrorMessage } from './mapping'
import { writeAleanPhoto } from './write-photo'

type Log = (level: 'info' | 'success' | 'warning' | 'error', message: string) => void

export async function unlinkAleanPhoto(localUrl: string) {
  if (!localUrl.startsWith(ALEAN_PHOTO_PUBLIC_PREFIX))
    return

  const filePath = aleanPhotoPath(localUrl.slice(ALEAN_PHOTO_PUBLIC_PREFIX.length))

  try {
    await unlink(filePath)
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error
      ? error.code
      : null

    if (code !== 'ENOENT')
      throw error
  }
}

export async function removePendingAleanPhotos(log: Log) {
  const hotelPhotos = await prisma.hotelImage.findMany({
    where: { pendingDelete: true }
  })
  const roomPhotos = await prisma.roomImage.findMany({
    where: { pendingDelete: true }
  })
  const total = hotelPhotos.length + roomPhotos.length

  log('info', `Неактуальных фото: ${total}`)

  for (const photo of hotelPhotos) {
    try {
      if (photo.localUrl)
        await unlinkAleanPhoto(photo.localUrl)

      await prisma.hotelImage.delete({
        where: { id: photo.id }
      })
      log('info', `Удалено фото отеля: ${photo.Url}`)
    } catch (error) {
      log('error', `Не удалось удалить фото отеля ${photo.Url}: ${getErrorMessage(error)}`)
    }
  }

  for (const photo of roomPhotos) {
    try {
      if (photo.localUrl)
        await unlinkAleanPhoto(photo.localUrl)

      await prisma.roomImage.delete({
        where: { id: photo.id }
      })
      log('info', `Удалено фото номера: ${photo.Url}`)
    } catch (error) {
      log('error', `Не удалось удалить фото номера ${photo.Url}: ${getErrorMessage(error)}`)
    }
  }
}

export async function downloadMissingAleanPhotos(log: Log) {
  const hotelPhotos = await prisma.hotelImage.findMany({
    where: {
      localUrl: null,
      pendingDelete: false
    }
  })
  const roomPhotos = await prisma.roomImage.findMany({
    where: {
      localUrl: null,
      pendingDelete: false
    }
  })
  const jobs = [
    ...hotelPhotos.map(photo => ({ kind: 'hotel' as const, photo })),
    ...roomPhotos.map(photo => ({ kind: 'room' as const, photo }))
  ]

  log('info', `Фото к скачиванию: ${jobs.length}`)

  for (const job of jobs) {
    try {
      const response = await fetch(job.photo.Url)

      if (!response.ok)
        throw new Error(`HTTP ${response.status}`)

      const localUrl = await writeAleanPhoto(new Uint8Array(await response.arrayBuffer()))

      if (!localUrl)
        throw new Error('Не удалось конвертировать фото')

      if (job.kind === 'hotel') {
        await prisma.hotelImage.update({
          where: { id: job.photo.id },
          data: { localUrl }
        })
      } else {
        await prisma.roomImage.update({
          where: { id: job.photo.id },
          data: { localUrl }
        })
      }

      log('success', `Скачано фото: ${job.photo.Url}`)
    } catch (error) {
      log('error', `Не удалось скачать фото ${job.photo.Url}: ${getErrorMessage(error)}`)
    }
  }
}
