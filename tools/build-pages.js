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

const cards = stories.map(story => {
  const { icon = '🎬', theme = '', interactive = false, game = false } = artwork[story.id] ?? {};
  const title = escapeHtml(story.title);
  return `        <li>
          <a class="card ${theme}" href="./films/${story.id}.html">
            <span class="art" aria-hidden="true">${icon}</span>
            <span class="card-title">${title}</span>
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
