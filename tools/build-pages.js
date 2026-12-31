'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { root, read, load } = require('./project');
const { renderStory } = require('./export');

const artwork = {
  'transformer-01': { icon: '🤖', theme: 'city' },
  'cosmic-defender': { icon: '🌠', theme: 'space', interactive: true, game: true },
  'space-escape-f': { icon: '🚀', theme: 'space', interactive: true },
  'golden-skeleton-guardian': { icon: '🛡️', interactive: true },
  'invisible-skeleton-two-guardians': { icon: '⚔️', interactive: true }
};
const escapeHtml = value => value.replace(/[&<>"]/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
})[char]);

const storiesDirectory = path.join(root, 'stories');
const stories = fs.readdirSync(storiesDirectory, { withFileTypes: true })
  .filter(file => file.isFile() && file.name.endsWith('.json'))
  .map(file => load(path.join(storiesDirectory, file.name)))
  .sort((a, b) => a.title.localeCompare(b.title, 'uk'));

if (!stories.length || new Set(stories.map(story => story.id)).size !== stories.length) {
  throw new Error('Каталог має містити історії з унікальними ID');
}

const games = fs.readdirSync(path.join(root, 'games'), { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(({ name: id }) => {
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid game ID: ' + id);
    const { title } = JSON.parse(read(`games/${id}/game.json`));
    if (!title?.trim()) throw new Error('Missing game title: ' + id);
    return { id, title, href: `./games/${id}/play.html`, cover: `./games/${id}/cover.webp` };
  })
  .sort((a, b) => a.title.localeCompare(b.title, 'uk'));

const entries = [
  { title: 'Втеча від Картун Кета', icon: '🐈‍⬛', href: './cartoon-cat/index.html' },
  { title: 'Монстр-трак: велика пригода', icon: '🛻', theme: 'city', href: './truck/index.html' },
  ...games,
  ...stories.map(({ id, title }) => ({
    title, href: `./films/${id}.html`, game: false, ...artwork[id]
  }))
];

const cards = entries.map(({ title, href, cover, icon = '🎬', theme = '', interactive, game = true }) => {
  const art = cover ? `<img class="art" src="${cover}" alt="">`
    : `<span class="art" aria-hidden="true">${icon}</span>`;
  return `        <li data-kind="${game ? 'games' : 'films'}">
          <a class="card ${theme}" href="${href}">
            ${art}
            <span class="card-title">${escapeHtml(title)}</span>
            <span class="launch">${game ? '▶ Грати' : interactive ? '▶ Дивитися й грати' : '▶ Дивитися'}</span>
          </a>
        </li>`;
});

const films = stories.map(story => ({
  id: story.id,
  html: renderStory(story, { catalogHref: '../index.html' })
}));
const output = path.join(root, 'dist', 'pages');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(path.join(output, 'films'), { recursive: true });
fs.writeFileSync(path.join(output, 'index.html'), read('site/index.html')
  .replace('<!-- cards -->', () => cards.join('\n')));
fs.copyFileSync(path.join(root, 'site', 'catalog.css'), path.join(output, 'catalog.css'));
for (const { id, html } of films) {
  fs.writeFileSync(path.join(output, 'films', id + '.html'), html);
}
console.log(path.join(output, 'index.html'));

const player = read('site/play.html');
for (const { id, title } of games) {
  const source = path.join(root, 'games', id);
  const destination = path.join(output, 'games', id);
  for (const file of ['index.html', 'cover.webp']) fs.accessSync(path.join(source, file));
  fs.cpSync(source, destination, {
    recursive: true,
    filter: file => !path.basename(file).startsWith('.') && !/\.(zip|md)$/i.test(file)
  });
  fs.writeFileSync(path.join(destination, 'play.html'),
    player.replaceAll('{{title}}', () => escapeHtml(title)));
}

// The game has its own installation scope. Inline its scripts for a standalone export.
const truck = path.join(output, 'truck');
fs.mkdirSync(truck);
const voices = JSON.parse(read('site/truck/voices.json'));
for (const clip of Object.values(voices)) {
  const bytes = fs.readFileSync(path.join(root, clip.path));
  if (bytes.length < 1024) throw new Error('Invalid truck voice: ' + clip.path);
  clip.audio = bytes.toString('base64');
}
const game = read('site/truck/index.html')
  .replace('<!-- voices -->', () => '<script type="application/json" id="clips">' + JSON.stringify(voices) + '</script>')
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + read('site/truck/style.css') + '</style>')
  .replace(/<script src="\.\/([a-z]+\.js)"><\/script>/g, (_, file) =>
    '<script>\n' + read('site/truck/' + file) + '\n</script>');
fs.writeFileSync(path.join(truck, 'index.html'), game);
// Local single-file edition beside the other games; installation belongs to Pages.
const standalone = game
  .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]+>/g, '')
  .replace('../index.html', './pages/index.html');
fs.writeFileSync(path.join(root, 'dist', 'monster-truck.html'), standalone);
const hash = require('node:crypto').createHash('sha256').update(game);
for (const file of ['192.png', '512.png', 'manifest.webmanifest']) {
  const content = fs.readFileSync(path.join(root, 'site/truck', file));
  hash.update(content);
  fs.writeFileSync(path.join(truck, file), content);
}
fs.writeFileSync(path.join(truck, 'sw.js'), read('site/truck/sw.js').replace('BUILD_ID', hash.digest('hex')));

require('node:child_process').execFileSync(process.execPath, [
  path.join(root, 'site/cartoon-cat-escape/build.mjs'), path.join(output, 'cartoon-cat')
]);
