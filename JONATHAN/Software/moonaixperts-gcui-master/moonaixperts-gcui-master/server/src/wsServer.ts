import { WS_PORT } from './global';
import { appRouter } from './router';
import { applyWSSHandler } from '@trpc/server/adapters/ws';
import { WebSocketServer } from 'ws';

const RESTART_INTERVAL = 3000;

export function runWsServer() {
  const logPrefix = '[ws server]';

  let wss: WebSocketServer;
  let handler: ReturnType<typeof applyWSSHandler>;

  function start() {
    console.log(logPrefix, 'Starting server...');

    wss = new WebSocketServer({ port: WS_PORT });

    handler = applyWSSHandler({ wss, router: appRouter });

    wss.on('listening', () => {
      console.log(logPrefix, 'Server started');
    });

    wss.on('connection', (ws, req) => {
      const connectionLogPrefix = `${logPrefix} [${req.socket.remoteAddress}]`;

      console.log(connectionLogPrefix, 'Client connected');

      ws.on('close', (code, reason) => {
        const reasonSuffix = reason.length ? `: ${reason}` : '';
        console.log(
          connectionLogPrefix,
          `Client connection closed (${code})${reasonSuffix}`,
        );
      });

      ws.on('error', (error) => {
        console.error(connectionLogPrefix, error);
        ws.close();
      });
    });

    wss.on('close', () => {
      console.log(logPrefix, 'Server stopped');
      restart();
    });

    wss.on('error', (error) => {
      console.error(logPrefix, error);
      wss.close();
    });
  }

  function restart() {
    console.log(
      logPrefix,
      `Restarting server in ${RESTART_INTERVAL / 1000} seconds...`,
    );
    setTimeout(start, RESTART_INTERVAL);
  }

  start();

  process.on('SIGTERM', () => {
    handler?.broadcastReconnectNotification();
    wss?.close();
  });
}
