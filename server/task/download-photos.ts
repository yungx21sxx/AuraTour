import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { ofetch } from 'ofetch';
import { mkdir } from "node:fs/promises";
import {prisma} from "#server/service/prisma.service";

// Для получения __dirname в ES-модулях
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);




const listing = await prisma.listing.findUnique({
    where: {
        id: 275
    },
    include: {
        manualListingData: {
            include: {
                photos: true,
            }
        }
    }
});
// Список URL изображений
const imageUrls = listing.manualListingData.photos.map(photo => `https://aura-tour-abkhazia.ru${photo.urlFull}`);


// Папка назначения
const outputDir = path.resolve(__dirname, 'output');

async function downloadImage(url, index) {
    try {
        const arrayBuffer = await ofetch(url, { responseType: 'arrayBuffer' });
        return { buffer: Buffer.from(arrayBuffer), index };
    } catch (err) {
        throw new Error(`Ошибка при загрузке ${url}: ${err.message}`);
    }
}


async function convertAndSave(buffer: Buffer, index: number) {
    const outputPath = path.join(outputDir, `image-${index + 1}.jpeg`);

    const image = sharp(buffer);
    const metadata = await image.metadata();

    if (!metadata.width || !metadata.height) {
        throw new Error('❌ Не удалось получить размеры изображения');
    }

    const newWidth = Math.round(metadata.width * 1.5);
    const newHeight = Math.round(metadata.height * 1.5);

    await image
        .resize(newWidth, newHeight)
        .jpeg({ quality: 85 })
        .toFile(outputPath);

    console.log(`✔️ Сохранено (увеличено до ${newWidth}x${newHeight}): ${outputPath}`);
}

async function main() {
    await mkdir(outputDir, { recursive: true });

    for (let i = 0; i < imageUrls.length; i++) {
        try {
            const { buffer, index } = await downloadImage(imageUrls[i], i);
            await convertAndSave(buffer, index);
        } catch (error) {
            console.log(error);
            console.error(`❌ Ошибка с изображением ${i + 1}:`, error.message);
        }
    }
}

main();

