import { db as kysely } from './src/db';
import { defineConfig, getKnexTimestampPrefix } from 'kysely-ctl';

export default defineConfig({
  kysely,
  migrations: {
    getMigrationPrefix: getKnexTimestampPrefix,
  },
  seeds: {
    getSeedPrefix: getKnexTimestampPrefix,
  },
});
