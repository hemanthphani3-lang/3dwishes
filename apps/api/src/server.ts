import { serve, getRequestListener } from '@hono/node-server';
import { createApiApp } from './app';

const port = Number(process.env.PORT) || 4000;
const app = createApiApp();

if (!process.env.VERCEL) {
  serve({
    fetch: app.fetch,
    port,
  });
  console.log(`Experience Platform API listening on http://localhost:${port}`);
}

const nodeListener = getRequestListener(app.fetch);

const handler: any = (req: any, res?: any) => {
  if (res && typeof res.writeHead === 'function') {
    return nodeListener(req, res);
  }
  return app.fetch(req);
};

Object.assign(handler, app);
if (process.env.VERCEL) {
  handler.fetch = app.fetch.bind(app);
}

export default handler;

