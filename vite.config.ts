import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Local dev-only bridge so `npm run dev` executes the real Netlify Functions v2
 * handlers under `netlify/functions/` without exposing server secrets to Vite's client bundle.
 * In production or under `netlify dev`, Netlify handles `/api/*` directly via `netlify.toml`.
 */
function localNetlifyFunctionsPlugin(): Plugin {
  return {
    name: 'local-netlify-functions-dev',
    apply: 'serve',
    configureServer(server) {
      const syncEnv = () => {
        const env = loadEnv('development', process.cwd(), '');
        for (const [key, value] of Object.entries(env)) {
          if (value !== undefined) {
            process.env[key] = value;
          }
        }
        if (!process.env.APP_ENV) {
          process.env.APP_ENV = 'development';
        }
      };

      syncEnv();

      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '';
        if (!rawUrl.startsWith('/api/')) {
          return next();
        }
        syncEnv();

        const urlObj = new URL(rawUrl, 'http://localhost:5173');
        const fnName = urlObj.pathname.replace(/^\/api\//, '').replace(/[^a-zA-Z0-9_-]/g, '');
        const fnPath = path.resolve(process.cwd(), 'netlify/functions', `${fnName}.js`);

        if (!fnName || !fs.existsSync(fnPath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              error: { code: 'NOT_FOUND', message: 'Function not found' },
            })
          );
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const bodyBuffer = Buffer.concat(chunks);

          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }

          const webRequest = new Request(urlObj.toString(), {
            method: req.method || 'GET',
            headers,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : bodyBuffer,
          });

          const mtime = fs.statSync(fnPath).mtimeMs;
          const mod = await import(`${pathToFileURL(fnPath).href}?t=${mtime}`);
          const handler = mod.default as (request: Request) => Promise<Response>;
          const webResponse = await handler(webRequest);

          res.statusCode = webResponse.status;
          webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });

          if (!webResponse.body) {
            res.end();
            return;
          }

          const outBuffer = Buffer.from(await webResponse.arrayBuffer());
          Readable.from(outBuffer).pipe(res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              error: {
                code: 'INTERNAL_ERROR',
                message: err instanceof Error ? err.message : 'Local function execution error',
              },
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localNetlifyFunctionsPlugin()],
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
    css: true,
    testTimeout: 15000,
  },
});
