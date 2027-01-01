import { startRetomada } from './api/lib/retomada';
import { startCatchup } from './api/lib/catchup';
import { startReminders } from './api/lib/reminders';
import http from 'http';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import apiHandler from './api/index';
import { startProspector } from './api/lib/prospector';
import { startBackup } from './api/lib/backup';
import { startConnectionWatch } from './api/lib/alert';
import { getEvolutionState } from './api/lib/evolution';
import { startLearning } from './api/lib/learning';
import { iniciarTortinha } from './api/lib/tortinha';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SO_LOCAL = process.platform === 'win32' && process.env.PERMITIR_REDE !== '1';
const DIST_DIR = path.resolve(__dirname, 'dist');
const PORT = process.env.PORT || 3000;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

const COMPRESSIBLE = /^(text\/|application\/(javascript|json)|image\/svg)/;
const gzipCache = new Map<string, { mtime: number; data: Buffer }>();
const wantsGzip = (res: http.ServerResponse) => /\bgzip\b/.test(String((res as any).req?.headers['accept-encoding'] || ''));

function serveStatic(res: http.ServerResponse, filePath: string, defaultStatus = 200) {
  try {
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      return false;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    let data: Buffer = fs.readFileSync(filePath);
    // Arquivos em /assets têm hash no nome: o navegador pode guardar para sempre.
    const headers: Record<string, string> = {
      'Content-Type': contentType,
      'Cache-Control': filePath.startsWith(path.join(DIST_DIR, 'assets') + path.sep) ? 'public, max-age=31536000, immutable' : 'no-cache',
    };
    if (COMPRESSIBLE.test(contentType)) {
      headers['Vary'] = 'Accept-Encoding';
      if (wantsGzip(res)) {
        const mtime = fs.statSync(filePath).mtimeMs;
        let hit = gzipCache.get(filePath);
        if (!hit || hit.mtime !== mtime) gzipCache.set(filePath, hit = { mtime, data: zlib.gzipSync(data) });
        data = hit.data;
        headers['Content-Encoding'] = 'gzip';
      }
    }
    res.writeHead(defaultStatus, headers);
    res.end(data);
    return true;
  } catch (err) {
    return false;
  }
}

const server = http.createServer(async (req, res) => {
  const url = req.url || '/';
  const pathname = url.split('?')[0];

  // Helper response methods for API compatibility
  const resCompat: any = res;
  resCompat.status = (code: number) => {
    res.statusCode = code;
    return resCompat;
  };
  resCompat.json = (data: any) => {
    res.setHeader('Content-Type', 'application/json');
    const body = JSON.stringify(data);
    if (body && body.length > 1024 && wantsGzip(res)) {
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.end(zlib.gzipSync(body));
    } else {
      res.end(body);
    }
    return resCompat;
  };
  resCompat.send = (data: any) => {
    if (typeof data === 'object') {
      return resCompat.json(data);
    }
    res.end(data);
    return resCompat;
  };

  // No notebook (Windows) só o próprio computador entra. Para abrir na rede: PERMITIR_REDE=1.
  if (SO_LOCAL && !/^(::1|(::ffff:)?127\.)/.test(req.socket.remoteAddress || '')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  // Route /api/* to the serverless router
  if (pathname.startsWith('/api')) {
    let bodyData = '';
    req.on('data', chunk => {
      bodyData += chunk;
    });
    req.on('end', async () => {
      try {
        if (bodyData && (req.headers['content-type'] || '').includes('application/json')) {
          (req as any).body = JSON.parse(bodyData);
        } else {
          (req as any).body = bodyData;
        }
      } catch {
        (req as any).body = bodyData;
      }

      try {
        await apiHandler(req as any, resCompat);
      } catch (err: any) {
        console.error('[Server API Error]:', err);
        if (!res.writableEnded) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err?.message || 'Internal Server Error' }));
        }
      }
    });
    return;
  }

  // Serve static files from dist
  const potentialFile = path.join(DIST_DIR, pathname);
  if (!potentialFile.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (serveStatic(res, potentialFile)) {
    return;
  }
  // Pasta com index.html (ex.: /previas/nome/): precisa da barra final para os caminhos relativos das imagens.
  try {
    if (fs.existsSync(potentialFile) && fs.statSync(potentialFile).isDirectory() && fs.existsSync(path.join(potentialFile, 'index.html'))) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: pathname + '/' });
        res.end();
        return;
      }
      if (serveStatic(res, path.join(potentialFile, 'index.html'))) return;
    }
  } catch { /* segue para o fallback */ }

  // SPA fallback to index.html
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (serveStatic(res, indexPath)) {
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`[Prospectfy Production Server] running on http://0.0.0.0:${PORT}`);
  startProspector();
  startCatchup();
  startReminders();
  startLearning();
  startBackup();
  startRetomada();
  void iniciarTortinha();
  startConnectionWatch(async () => getEvolutionState());
});
