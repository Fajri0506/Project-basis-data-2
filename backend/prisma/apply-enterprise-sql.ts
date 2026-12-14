import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

function findMysqlBin(): string {
  const candidates = [
    'D:\\xampp\\mysql\\bin\\mysql.exe',
    'C:\\xampp\\mysql\\bin\\mysql.exe',
    'mysql',
  ];
  for (const bin of candidates) {
    if (bin === 'mysql' || fs.existsSync(bin)) {
      return bin;
    }
  }
  return 'mysql';
}

function parseDatabaseUrl(urlStr: string) {
  const parsed = new URL(urlStr);
  return {
    host: parsed.hostname || '127.0.0.1',
    port: parsed.port || '3306',
    user: decodeURIComponent(parsed.username || 'root'),
    password: decodeURIComponent(parsed.password || ''),
    database: parsed.pathname.replace(/^\//, ''),
  };
}

function applyEnterpriseSql() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL belum diatur di backend/.env');
  }
  const cfg = parseDatabaseUrl(dbUrl);
  const mysqlBin = findMysqlBin();
  const sqlFile = path.resolve(__dirname, 'sql/02_enterprise_objects.sql');
  const sqlContent = fs.readFileSync(sqlFile, 'utf-8');

  const args = ['-h', cfg.host, '-P', cfg.port, '-u', cfg.user];
  if (cfg.password) {
    args.push(`-p${cfg.password}`);
  }
  args.push(cfg.database);

  execFileSync(mysqlBin, args, {
    input: sqlContent,
    stdio: ['pipe', 'inherit', 'inherit'],
  });

  console.log('Semua objek SQL Enterprise (VIEW, FUNCTION, PROCEDURE, TRIGGER, EVENT, FULLTEXT) berhasil diterapkan.');
}

applyEnterpriseSql();
