import { loadEnv as rsbuildLoadEnv } from '@rsbuild/core';
import { type } from 'arktype';

const Port = type('string.integer.parse').to('number > 0');
const OptionalPort = Port.or(
  type('"" | undefined').pipe(() => undefined),
).default('');

const Url = type('string.url');
const OptionalUrl = Url.or(
  type('"" | undefined').pipe(() => undefined),
).default('');

const Env = type({
  PUBLIC_HTTP_PORT: Port,
  PUBLIC_WS_PORT: Port,
  PUBLIC_APP_NAME: 'string > 0',
  PUBLIC_APP_DATA_PATH: type('string | undefined')
    .pipe((path) => path || undefined)
    .default(undefined),
  PUBLIC_ACCELERATION_CONTROLLER_URL: OptionalUrl,
  PUBLIC_INVERTER_CONTROLLER_URL: OptionalUrl,
  PUBLIC_RUN_MOCK_CONTROLLERS: type('"true" | "false" | ""')
    .pipe((val) => val === 'true')
    .default(''),
  PUBLIC_MOCK_ACCELERATION_CONTROLLER_PORT: OptionalPort,
  PUBLIC_MOCK_INVERTER_CONTROLLER_PORT: OptionalPort,
}).narrow((env) => {
  return Boolean(
    !env.PUBLIC_RUN_MOCK_CONTROLLERS ||
      (env.PUBLIC_MOCK_ACCELERATION_CONTROLLER_PORT &&
        env.PUBLIC_MOCK_INVERTER_CONTROLLER_PORT),
  );
});

const { rawPublicVars } = await rsbuildLoadEnv({
  cwd: import.meta.dirname,
  mode: process.env.NODE_ENV ?? 'development',
});

const env = Env.assert(rawPublicVars);

const define = /** @type {(keyof typeof env)[]} */ (Object.keys(env)).reduce(
  (define, key) => {
    const stringified = JSON.stringify(env[key]);
    return Object.assign(define, {
      [`import.meta.env.${key}`]: stringified,
      [`process.env.${key}`]: stringified,
    });
  },
  /** @type {Record<string, string>} */ ({}),
);

export { env, define };
