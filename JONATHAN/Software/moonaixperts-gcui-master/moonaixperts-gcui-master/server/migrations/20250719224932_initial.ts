import { type ExperimentKind, experimentKinds } from '$shared/utils';
import type { Database } from '../src/db/types';
import { type Kysely, sql } from 'kysely';

export async function up(db: Kysely<{}>): Promise<void> {
  const createExperimentTable = async (kind: ExperimentKind) => {
    await db.schema
      .createTable(`${kind}_experiment`)
      .addColumn('id', 'integer', (col) => col.primaryKey().autoIncrement())
      .addColumn('name', 'text')
      .addColumn('time_started', 'text', (col) => col.notNull())
      .addColumn('time_ended', 'text')
      .modifyEnd(sql`strict`)
      .execute();

    await db.schema
      .createIndex(`${kind}_experiment_time_ended_index`)
      .on(`${kind}_experiment`)
      .column('time_ended')
      .execute();
  };

  for (const kind of experimentKinds) {
    await createExperimentTable(kind);
  }

  const createExperimentDataTable = (
    kind: ExperimentKind,
    columns: string[],
  ) => {
    let ctb = db.schema
      .createTable(`${kind}_experiment_data`)
      .addColumn('timestamp', 'real', (col) => col.primaryKey())
      .addColumn('time_created', 'text', (col) => col.notNull());
    for (const column of columns) {
      ctb = ctb.addColumn(column, 'real', (col) => col.notNull());
    }
    return ctb.modifyEnd(sql`strict`).execute();
  };

  await createExperimentDataTable('hammer', ['x', 'y', 'z']);
  await createExperimentDataTable('vibration', [
    'top_x',
    'top_y',
    'top_z',
    'bottom_x',
    'bottom_y',
    'bottom_z',
  ]);

  await db.schema
    .createTable('inverter_data')
    .addColumn('timestamp', 'text', (col) => col.primaryKey())
    .addColumn('time_created', 'text', (col) => col.notNull())
    .addColumn('display_data', 'text', (col) => col.notNull())
    .modifyEnd(sql`strict`)
    .execute();
}

export async function down(db: Kysely<Database>): Promise<void> {
  await db.schema.dropTable('inverter_data').execute();
  for (const kind of experimentKinds) {
    await db.schema.dropTable(`${kind}_experiment_data`).execute();
    await db.schema.dropIndex(`${kind}_experiment_time_ended_index`).execute();
    await db.schema.dropTable(`${kind}_experiment`).execute();
  }
}
