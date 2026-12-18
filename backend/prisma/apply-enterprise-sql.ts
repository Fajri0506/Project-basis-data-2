import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

/**
 * Memecah skrip SQL PostgreSQL menjadi statement terpisah dengan tetap menjaga blok $$ ... $$.
 */
function splitPostgresStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inDollarQuote = false;
  let i = 0;

  while (i < sql.length) {
    // Abaikan komentar satu baris (-- ...) di luar blok dollar-quote
    if (!inDollarQuote && sql[i] === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i++;
      continue;
    }

    if (sql[i] === '$' && sql[i + 1] === '$') {
      inDollarQuote = !inDollarQuote;
      current += '$$';
      i += 2;
      continue;
    }

    if (!inDollarQuote && sql[i] === ';') {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = '';
      i++;
      continue;
    }

    current += sql[i];
    i++;
  }

  const tail = current.trim();
  if (tail.length > 0) {
    statements.push(tail);
  }
  return statements;
}

async function applyEnterpriseSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL belum diatur di environment atau backend/.env');
  }

  const sqlFile = path.resolve(__dirname, 'sql/02_enterprise_objects_pg.sql');
  const sqlContent = fs.readFileSync(sqlFile, 'utf-8');
  const statements = splitPostgresStatements(sqlContent);

  console.log(`Menerapkan ${statements.length} objek SQL PostgreSQL (Neon)...`);
  for (let idx = 0; idx < statements.length; idx++) {
    await prisma.$executeRawUnsafe(statements[idx]);
  }

  console.log('Semua objek SQL Enterprise PostgreSQL (VIEW, FUNCTION, PROCEDURE, TRIGGER, GIN FULLTEXT) berhasil diterapkan.');
}

applyEnterpriseSql()
  .catch((err) => {
    console.error('Gagal menerapkan objek SQL Enterprise:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
