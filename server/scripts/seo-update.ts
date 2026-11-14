import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { prisma } from '#server/db/prisma';

const seoPagesSchema = z.array(
  z.object({
    id: z.number().int().positive(),
    title: z.string().min(1),
    description: z.string().min(1),
  }),
);

async function main() {
  const seoPagesJSON = readFileSync('./seo.json', 'utf8');
  const seoPages = seoPagesSchema.parse(JSON.parse(seoPagesJSON));

  await prisma.$transaction(
    seoPages.map((page) =>
      prisma.seoPage.update({
        where: { id: page.id },
        data: {
          title: page.title,
          description: page.description,
          lastModified: new Date(),
        },
      }),
    ),
  );

  console.log(`Обновлено страниц: ${seoPages.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
