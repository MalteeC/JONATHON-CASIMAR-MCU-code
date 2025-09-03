import type { IdType } from '../schema';
import type {
  GeneratedAlways,
  Insertable,
  Selectable,
  Updateable,
} from 'kysely';

export interface Database {
  hammer_experiment: ExperimentTable;
  vibration_experiment: ExperimentTable;
  hammer_experiment_data: HammerExperimentDataTable;
  vibration_experiment_data: VibrationExperimentDataTable;
  inverter_data: InverterDataTable;
}

export interface ExperimentTable {
  id: GeneratedAlways<IdType>;
  name: string | null;
  time_started: string;
  time_ended: string | null;
}

export type DbExperiment = Selectable<ExperimentTable>;
export type DbNewExperiment = Insertable<ExperimentTable>;
export type DbExperimentUpdate = Updateable<ExperimentTable>;

interface DataTable {
  timestamp: number;
  time_created: string;
}

export interface HammerExperimentDataTable extends DataTable {
  x: number;
  y: number;
  z: number;
}

export type DbHammerExperimentData = Selectable<HammerExperimentDataTable>;
export type DbNewHammerExperimentData = Insertable<HammerExperimentDataTable>;
export type DbHammerExperimentDataUpdate =
  Updateable<HammerExperimentDataTable>;

export interface VibrationExperimentDataTable extends DataTable {
  top_x: number;
  top_y: number;
  top_z: number;
  bottom_x: number;
  bottom_y: number;
  bottom_z: number;
}

export type DbVibrationExperimentData =
  Selectable<VibrationExperimentDataTable>;
export type DbNewVibrationExperimentData =
  Insertable<VibrationExperimentDataTable>;
export type DbVibrationExperimentDataUpdate =
  Updateable<VibrationExperimentDataTable>;

export interface InverterDataTable extends DataTable {
  display_data: string;
}

export type DbInverterData = Selectable<InverterDataTable>;
export type DbNewInverterData = Insertable<InverterDataTable>;
export type DbInverterDataUpdate = Updateable<InverterDataTable>;
