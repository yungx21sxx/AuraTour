import { randomUUID } from 'node:crypto'
import { mkdirSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import sharp from 'sharp'

const url = process.argv[2]
  || 'https://uploads2.stells.info/storage/jpg/8/af/8af707a2a64f81b8a74ce0e235e0432e.jpg'

const response = await fetch(url)

if (!response.ok)
  throw new Error(`HTTP ${response.status} ${url}`)

const buffer = Buffer.from(await response.arrayBuffer())
const image = sharp(buffer)
const meta = await image.metadata()

if (!meta.width || !meta.height)
  throw new Error('Не удалось прочитать размер фото')

const isPortrait = meta.height > meta.width
const resizeOptions = isPortrait
  ? (meta.height > 1080 ? { height: 1080, fit: 'inside' } : null)
  : (meta.width > 1920 ? { width: 1920, fit: 'inside' } : null)
const dir = path.resolve('alean-uploads')
const fileName = `${randomUUID()}.webp`
const filePath = path.join(dir, fileName)

mkdirSync(dir, { recursive: true })

if (resizeOptions)
  await image.resize(resizeOptions).webp({ quality: 80 }).toFile(filePath)
else
  await image.webp({ quality: 80 }).toFile(filePath)

const saved = await sharp(filePath).metadata()

console.log(JSON.stringify({
  source: { url, width: meta.width, height: meta.height, format: meta.format },
  saved: {
    path: `/alean-uploads/${fileName}`,
    file: filePath,
    bytes: statSync(filePath).size,
    width: saved.width,
    height: saved.height,
    resized: Boolean(resizeOptions)
  }
}, null, 2))
