import { APP_DATA_PATH } from '../global';
import type { Database } from './types';
import SQLite from 'better-sqlite3';
import { Kysely, SqliteDialect } from 'kysely';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

await mkdir(APP_DATA_PATH, { recursive: true });

const databaseFileName = 'db.sqlite';
const databaseFilePath = join(APP_DATA_PATH, databaseFileName);

const database = new SQLite(databaseFilePath);
database.pragma('journal_mode = WAL');
database.defaultSafeIntegers();

const dialect = new SqliteDialect({ database });

export const db = new Kysely<Database>({ dialect });
