import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';

const defaultDatabaseUrl = 'file:./prisma/dev.db';

function resolveProjectRoot(startDirectory: string) {
  let currentDirectory = startDirectory;

  while (true) {
    if (
      existsSync(join(currentDirectory, 'package.json')) &&
      existsSync(join(currentDirectory, 'prisma'))
    ) {
      return currentDirectory;
    }

    const parentDirectory = dirname(currentDirectory);

    if (parentDirectory === currentDirectory) {
      return startDirectory;
    }

    currentDirectory = parentDirectory;
  }
}

/** Нормализует SQLite DATABASE_URL и делает относительный путь абсолютным от корня проекта. */
function resolveDatabaseUrl(databaseUrl: string) {
  if (!databaseUrl.startsWith('file:')) {
    return databaseUrl;
  }

  const sqlitePath = databaseUrl.slice('file:'.length);

  if (sqlitePath === ':memory:' || isAbsolute(sqlitePath)) {
    return databaseUrl;
  }

  const projectRoot = resolveProjectRoot(process.cwd());

  return `file:${resolve(projectRoot, sqlitePath)}`;
}

const databaseUrl = resolveDatabaseUrl(process.env.DATABASE_URL ?? defaultDatabaseUrl);

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
  prismaAdapter?: PrismaBetterSqlite3;
};

const adapter =
  globalForPrisma.prismaAdapter ??
  new PrismaBetterSqlite3(
    {
      url: databaseUrl,
    },
    {
      timestampFormat: 'unixepoch-ms',
    },
  );

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaAdapter = adapter;
  globalForPrisma.prisma = prisma;
}
