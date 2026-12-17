const http = require('http');
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, 'http://localhost:3000');

  if (parsedUrl.pathname === '/media') {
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
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }

      if (!upstream.body) {
        return res.end();
      }

      Readable.fromWeb(upstream.body).pipe(res);
    } catch (err) {
      res.statusCode = 502;
      res.end(`Failed to fetch media: ${err.message}`);
    }
    return;
  }

  const file = parsedUrl.pathname === '/' ? '/index.html' : parsedUrl.pathname;
  const filename = path.join(process.cwd(), file.replace(/^\//, ''));

  try {
    res.end(fs.readFileSync(filename));
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
});

server.listen(3000, 'localhost', () =>
  console.log('Server listening on http://localhost:3000/')
);
