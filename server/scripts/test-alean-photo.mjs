import { Buffer } from 'node:buffer'
import { randomUUID } from 'node:crypto'
import { mkdirSync, statSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import sharp from 'sharp'

sharp.concurrency(1)
sharp.cache(false)

const url = process.argv[2]
  || 'https://uploads2.stells.info/storage/jpg/8/af/8af707a2a64f81b8a74ce0e235e0432e.jpg'

const response = await fetch(url)

if (!response.ok)
  throw new Error(`HTTP ${response.status} ${url}`)

const buffer = Buffer.from(await response.arrayBuffer())
const sharpOptions = { sequentialRead: true, limitInputPixels: 40_000_000 }
const probe = sharp(buffer, sharpOptions)
const meta = await probe.metadata()
probe.destroy()

if (!meta.width || !meta.height)
  throw new Error('Не удалось прочитать размер фото')

const isPortrait = meta.height > meta.width
const resizeOptions = isPortrait
  ? (meta.height > 1080
      ? { height: 1080, fit: 'inside' }
      : null)
  : (meta.width > 1920
      ? { width: 1920, fit: 'inside' }
      : null)
const resized = sharp(buffer, sharpOptions)

if (resizeOptions)
  resized.resize(resizeOptions)

const raw = await resized.raw().toBuffer({ resolveWithObject: true })
resized.destroy()

const dir = path.resolve('alean-uploads')
const fileName = `${randomUUID()}.webp`
const filePath = path.join(dir, fileName)

mkdirSync(dir, { recursive: true })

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

const saved = await sharp(filePath).metadata()

console.log(JSON.stringify({
  source: {
    url,
    width: meta.width,
    height: meta.height,
    format: meta.format
  },
  saved: {
    path: `/alean-uploads/${fileName}`,
    file: filePath,
    bytes: statSync(filePath).size,
    width: saved.width,
    height: saved.height,
    quality,
    resized: Boolean(resizeOptions)
  }
}, null, 2))
