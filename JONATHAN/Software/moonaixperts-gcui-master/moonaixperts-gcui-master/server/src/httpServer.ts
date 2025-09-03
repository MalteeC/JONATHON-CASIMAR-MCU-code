import { HTTP_PORT } from './global';
import { appRouter } from './router';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import express from 'express';
import { join } from 'path';
import { fileURLToPath } from 'url';

export function runHttpServer() {
  const logPrefix = '[http server]';

  const app = express();

  app.use('/api', createExpressMiddleware({ router: appRouter }));

  if (process.env.NODE_ENV === 'production') {
    app.use(
      express.static(
        join(fileURLToPath(import.meta.url), '../../../client/dist'),
      ),
    );
  }

  app.listen(HTTP_PORT, () => {
    console.log(logPrefix, `Server running on http://localhost:${HTTP_PORT}`);
  });
}
