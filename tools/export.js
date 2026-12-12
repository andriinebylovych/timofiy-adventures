'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { root, read, template, load, inlineAudio } = require('./project');

function renderStory(story, { catalogHref } = {}) {
  const json = JSON.stringify({ ...story, audio: inlineAudio(story.audio) }).replace(/</g,'\\u003c');
  return template()
    .replace('<!-- catalog-link -->', () => catalogHref
      ? '<a class="catalog-link" href="' + catalogHref + '">‹ Меню</a>'
      : '')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_, file) => '<style>\n' + read(file) + '\n</style>')
    .replace(/<script src="([^"]+)"><\/script>/g,(_, file) => {
      const code = read(file);
      if (/<\/script/i.test(code)) throw new Error('Неприпустимий закривальний тег у ' + file);
      return '<script>\n' + code + '\n</script>';
    })
    .replace(/(<script type="application\/json" id="story") data-src="[^"]+">/,(_, tag) => tag + '>' + json);
}

function exportStory(input) {
  const story = load(input);
  const directory = path.join(root,'dist');
  const output = path.join(directory,story.id + '.html');
  fs.mkdirSync(directory,{ recursive:true });
  fs.writeFileSync(output,renderStory(story));
  return output;
}
if (require.main === module) {
  try {
    console.log(exportStory(process.argv[2]));
  } catch (error) {
    console.error('Експорт не виконано: ' + error.message);
    process.exitCode = 1;
  }
}
module.exports = { exportStory, renderStory };
