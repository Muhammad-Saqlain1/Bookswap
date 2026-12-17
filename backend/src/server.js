// Backend entry point: validates configuration and starts the HTTP server.
import { serve } from '@hono/node-server';
import app from './app.js';

// Fail at startup if required configuration is missing or weak.
if (!process.env.DATABASE_URL || (process.env.JWT_SECRET?.length ?? 0) < 32) {
  throw new Error('Set DATABASE_URL and a JWT_SECRET of at least 32 characters');
}

serve({
  fetch: app.fetch,
  port: Number(process.env.PORT) || 3000,
  hostname: '0.0.0.0',
}, ({ port }) =>
  console.log(`BookSwap Hub on port ${port}`),
);
