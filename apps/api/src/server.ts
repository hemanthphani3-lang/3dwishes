import { serve } from '@hono/node-server';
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

export default app;
