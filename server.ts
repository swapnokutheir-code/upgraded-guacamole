import express from 'express';
import http from 'node:http';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { initDatabase, db } from './src/server/db.ts';
import { v1Router } from './src/server/routes/v1.ts';
import { attachLizaLiveWebSocket } from './src/server/liveVoice.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createApp() {
  initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '35mb' }));
  app.use(express.urlencoded({ extended: true, limit: '35mb' }));

  // Basic security headers (preserve iframe embed compatibility)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
    next();
  });

  // Serve uploaded campaign videos, posters & thumbnails safely across dev and production
  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=604800');
      },
    })
  );

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: https://swapsnokutheir.com/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const base = 'https://swapsnokutheir.com';
    const staticRoutes = [
      '/',
      '/shop',
      '/try-on',
      '/track-order',
      '/verify-member',
      '/seller',
      '/affiliate',
      '/about',
      '/contact',
      '/chairman',
      '/managing-director',
      '/faq',
      '/shipping-policy',
      '/returns-refund',
      '/privacy-policy',
      '/terms',
    ];
    const catSlugs = (db.prepare(`SELECT slug FROM categories WHERE active = 1 ORDER BY sort_order ASC`).all() as Array<{ slug: string }>).map(
      (c) => `/category/${c.slug}`
    );
    const prodSlugs = (db.prepare(`SELECT slug FROM products WHERE status = 'active'`).all() as Array<{ slug: string }>).map(
      (p) => `/product/${p.slug}`
    );
    const urls = [...staticRoutes, ...catSlugs, ...prodSlugs];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${base}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.use('/api/v1', v1Router);

  if (process.env.NODE_ENV === 'production' && process.env.VERCEL !== '1') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/ws/')) {
        next();
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (!fs.existsSync(indexFile)) {
        res.status(503).send('Production bundle not built yet. Run "npm run build" before starting in production.');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexFile);
    });
  } else if (process.env.SKIP_VITE !== '1') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Safe global error handler without stack trace leaks
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[Server Error]', err instanceof Error ? err.message : 'Unexpected server error');
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return app;
}

// Background persistent maintenance runner (runs independent of client browsers)
function startBackgroundScheduler(): ReturnType<typeof setInterval> {
  const runInventoryScan = () => {
    try {
      const lowStock = db
        .prepare(`SELECT COUNT(*) as c FROM products WHERE status = 'active' AND stock_qty <= 10`)
        .get() as { c: number };
      db.prepare(
        `UPDATE background_jobs SET status = 'completed', last_run_at = ?, payload_json = ? WHERE id = 'job_inv_audit'`
      ).run(new Date().toISOString(), JSON.stringify({ lowStockThreshold: 10, detectedLowStock: lowStock.c }));
    } catch (err) {
      console.error('Background inventory scan failed:', err);
    }
  };

  runInventoryScan();
  const timer = setInterval(runInventoryScan, 30 * 60 * 1000);
  timer.unref();
  return timer;
}

const isMainModule = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMainModule) {
  const port = Number(process.env.PORT || 3000);
  createApp().then((app) => {
    const httpServer = http.createServer(app);
    const wss = attachLizaLiveWebSocket(httpServer);
    const scanTimer = startBackgroundScheduler();

    const shutdown = (signal: string) => {
      console.log(`Received ${signal}, shutting down gracefully...`);
      clearInterval(scanTimer);
      try {
        wss.close();
      } catch {
        // ignore
      }
      httpServer.close(() => {
        try {
          db.pragma('wal_checkpoint(TRUNCATE)');
          db.close();
        } catch {
          // ignore
        }
        process.exit(0);
      });
      setTimeout(() => process.exit(0), 5000).unref();
    };

    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));

    httpServer.listen(port, '0.0.0.0', () => {
      console.log(
        `Swapno Kutheir (swapsnokutheir.com) [${process.env.NODE_ENV || 'development'}] listening on http://0.0.0.0:${port}`
      );
    });
  });
}
