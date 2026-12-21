'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { root } = require('./project');

const types = {
  '.png':'image/png', '.webmanifest':'application/manifest+json',
  '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.wav':'audio/wav', '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.m4a':'audio/mp4', '.aac':'audio/aac', '.webm':'audio/webm'
};
const port = Number(process.env.PORT ?? 8000);
http.createServer((request,response) => {
  try {
    const url = new URL(request.url,'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    const absolute = path.resolve(root,file);
    const type = types[path.extname(absolute)];
    if (!type || !absolute.startsWith(root + path.sep) || file.split('/').some(part => part.startsWith('.'))) throw new Error('Not found');
    let content = fs.readFileSync(absolute);
    const story = url.searchParams.get('story');
    if (file === 'index.html' && story && /^[a-z0-9][a-z0-9-]*$/.test(story)) {
      content = content.toString().replace(/data-src="[^"]+"/,'data-src="stories/' + story + '.json"');
    }
    response.writeHead(200,{ 'Content-Type': type + (type.startsWith('audio/') ? '' : '; charset=utf-8') });
    response.end(content);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port,'127.0.0.1',() => console.log('http://127.0.0.1:' + port));
