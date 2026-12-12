import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import vue from '@vitejs/plugin-vue';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_ROOT = path.resolve(__dirname, '../assets');
const RUNTIME_ASSET_DIRS = ['animated-webp', 'sprite', 'layers', 'extras'] as const;

const MIME_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.json': 'application/json; charset=utf-8',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
};

function createAssetsMiddleware(baseUrl: string) {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const assetsPrefix = `${normalizedBase}/assets/`;

  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
      next();
      return;
    }

    const rawPath = req.url.split('?')[0] ?? '';
    if (!rawPath.startsWith(assetsPrefix)) {
      next();
      return;
    }

    let decodedRel: string;
    try {
      decodedRel = decodeURIComponent(rawPath.slice(assetsPrefix.length));
    } catch {
      res.statusCode = 400;
      res.end('Bad Request');
      return;
    }

    const resolved = path.resolve(ASSETS_ROOT, decodedRel);
    if (resolved !== ASSETS_ROOT && !resolved.startsWith(`${ASSETS_ROOT}${path.sep}`)) {
      console.error(`[cyber-pet-assets] 403 forbidden path: ${rawPath} -> ${resolved}`);
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    let stat: fs.Stats;
    try {
      stat = fs.statSync(resolved);
    } catch {
      console.error(`[cyber-pet-assets] 404 missing asset: ${rawPath}`);
      next();
      return;
    }

    if (!stat.isFile()) {
      console.error(`[cyber-pet-assets] non-file asset: ${rawPath}`);
      next();
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const totalSize = stat.size;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    const rangeHeader = req.headers.range;
    if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        console.error(`[cyber-pet-assets] 416 invalid range "${rangeHeader}" for ${rawPath}`);
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        res.end();
        return;
      }

      const startStr = match[1] ?? '';
      const endStr = match[2] ?? '';
      let start = startStr === '' ? 0 : Number(startStr);
      let end = endStr === '' ? totalSize - 1 : Number(endStr);

      if (startStr === '' && endStr !== '') {
        // Suffix range: last N bytes
        const suffixLen = Number(endStr);
        start = Math.max(0, totalSize - suffixLen);
        end = totalSize - 1;
      }

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end >= totalSize ||
        start > end
      ) {
        console.error(`[cyber-pet-assets] 416 unsatisfiable range "${rangeHeader}" for ${rawPath}`);
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        res.end();
        return;
      }

      const chunkSize = end - start + 1;
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', chunkSize);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(resolved, { start, end }).pipe(res);
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Length', totalSize);

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(resolved).pipe(res);
  };
}

function cyberPetAssetsPlugin(): Plugin {
  let outDir = path.resolve(__dirname, 'dist');
  let baseUrl = '/';

  return {
    name: 'cyber-pet-assets',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
      baseUrl = config.base;
    },
    configureServer(server) {
      server.middlewares.use(createAssetsMiddleware(baseUrl));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createAssetsMiddleware(baseUrl));
    },
    writeBundle() {
      const targetRoot = path.join(outDir, 'assets');
      fs.mkdirSync(targetRoot, { recursive: true });
      for (const dir of RUNTIME_ASSET_DIRS) {
        const srcDir = path.join(ASSETS_ROOT, dir);
        const destDir = path.join(targetRoot, dir);
        if (fs.existsSync(srcDir)) {
          fs.cpSync(srcDir, destDir, { recursive: true, force: true });
        }
      }
    },
  };
}

export default defineConfig({
  root: __dirname,
  plugins: [vue(), cyberPetAssetsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    fs: {
      allow: [path.resolve(__dirname, '..')],
    },
  },
});
