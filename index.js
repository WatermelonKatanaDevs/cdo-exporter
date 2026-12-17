const http = require('http');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, 'http://localhost:3000');

  if (parsedUrl.pathname === '/media') {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.setHeader('Allow', 'GET, HEAD');
      return res.end('Method not allowed');
    }

    const targetUrl = parsedUrl.searchParams.get('u');
    if (!targetUrl) {
      res.statusCode = 400;
      return res.end('Missing "u" query parameter');
    }

    let validUrl;
    try {
      validUrl = new URL(targetUrl);
      if (!['http:', 'https:'].includes(validUrl.protocol)) {
        res.statusCode = 400;
        return res.end('Only http and https URLs are allowed');
      }
    } catch {
      res.statusCode = 400;
      return res.end('Invalid URL');
    }

    try {
      const upstream = await fetch(validUrl.toString());
      res.statusCode = upstream.status;

      const contentType = upstream.headers.get('content-type');
      if (contentType) res.setHeader('Content-Type', contentType);

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);

      if (req.method === 'HEAD' || !upstream.body) return res.end();
      Readable.fromWeb(upstream.body).pipe(res);
    } catch (error) {
      res.statusCode = 502;
      res.end('Failed to fetch media: ' + (error?.message || String(error)));
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    return res.end('Method not allowed');
  }

  let requestedPath;
  try {
    requestedPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    res.statusCode = 400;
    return res.end('Invalid file path');
  }

  if (requestedPath === '/') requestedPath = '/index.html';
  const relativePath = requestedPath.replace(/^[/\\\\]+/, '');
  const pathSegments = relativePath.split(/[\\\\/]+/);
  if (!relativePath || pathSegments.some(segment => !segment || segment === '.' || segment === '..')) {
    res.statusCode = 400;
    return res.end('Invalid file path');
  }

  const projectRoot = path.resolve(process.cwd());
  const filename = path.resolve(projectRoot, relativePath);
  const projectRootPrefix = projectRoot.endsWith(path.sep) ? projectRoot : projectRoot + path.sep;
  if (filename !== projectRoot && !filename.startsWith(projectRootPrefix)) {
    res.statusCode = 403;
    return res.end('Forbidden');
  }

  try {
    const stats = fs.statSync(filename);
    if (!stats.isFile()) {
      res.statusCode = 404;
      return res.end('Not found');
    }

    res.setHeader('Content-Type', CONTENT_TYPES[path.extname(filename).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Content-Length', stats.size);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'HEAD') return res.end();
    res.end(fs.readFileSync(filename));
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
});

server.listen(3000, 'localhost', () =>
  console.log('Server listening on http://localhost:3000/')
);
