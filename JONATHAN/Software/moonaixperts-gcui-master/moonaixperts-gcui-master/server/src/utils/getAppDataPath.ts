import { homedir, platform } from 'node:os';
import { join } from 'node:path';

export function getAppDataPath(appName?: string): string {
  const appDataPath = (function () {
    switch (platform()) {
      case 'win32':
        return process.env.APPDATA || join(homedir(), 'AppData', 'Roaming');

      case 'darwin':
        return join(homedir(), 'Library', 'Application Support');

      default:
        return process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
    }
  })();

  if (!appName) {
    return appDataPath;
  }

  const normalizedAppName = (appDataPath === homedir() ? '.' : '') + appName;
  return join(appDataPath, normalizedAppName);
}
