import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { cwd, env } from 'node:process'

/**
 * Filesystem locations for uploaded media.
 *
 * `UPLOAD_DIR` and `VIDEO_DIR` are read at runtime. When unset, files are
 * stored in `<cwd>/uploads` and `<cwd>/videos`.
 *
 * Public URLs stay stable and do not mirror the video directory:
 * - `/uploads/<file>.webp` is a file in `UPLOAD_DIR`
 * - `/uploads/video/<file>.mp4` is a file in `VIDEO_DIR` (not `UPLOAD_DIR/video`)
 */
export const PHOTO_PUBLIC_PREFIX = '/uploads/'
export const VIDEO_PUBLIC_PREFIX = '/uploads/video/'
export const ALEAN_PHOTO_PUBLIC_PREFIX = '/alean-uploads/'

function configuredDir(name: string): string | undefined {
  // Bracket access so the bundler cannot inline the value at build time.
  const raw = env[name]
  if (typeof raw !== 'string')
    return undefined
  const trimmed = raw.trim()
  if (!trimmed)
    return undefined
  return path.resolve(trimmed)
}

export function getUploadDir(): string {
  return configuredDir('UPLOAD_DIR') ?? path.resolve(cwd(), 'uploads')
}

export function getVideoDir(): string {
  return configuredDir('VIDEO_DIR') ?? path.resolve(cwd(), 'videos')
}

export function getAleanUploadDir(): string {
  return configuredDir('ALEAN_UPLOAD_DIR') ?? path.resolve(cwd(), 'alean-uploads')
}

function ensureDir(dir: string): string {
  mkdirSync(dir, { recursive: true })
  return dir
}

export function ensureUploadDir(): string {
  return ensureDir(getUploadDir())
}

export function ensureVideoDir(): string {
  return ensureDir(getVideoDir())
}

export function ensureAleanUploadDir(): string {
  return ensureDir(getAleanUploadDir())
}

export function photoPath(fileName: string): string {
  return path.join(getUploadDir(), path.basename(fileName))
}

export function videoPath(fileName: string): string {
  return path.join(getVideoDir(), path.basename(fileName))
}

export function aleanPhotoPath(fileName: string): string {
  return path.join(getAleanUploadDir(), path.basename(fileName))
}
