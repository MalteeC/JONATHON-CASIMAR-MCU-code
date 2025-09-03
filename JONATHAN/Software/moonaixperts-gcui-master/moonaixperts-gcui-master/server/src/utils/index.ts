export * from './errors';
export { getAppDataPath } from './getAppDataPath';

export function now() {
  return new Date().toISOString();
}
