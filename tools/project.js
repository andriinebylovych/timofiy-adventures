'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname,'..');
const read = relative => fs.readFileSync(path.join(root,relative),'utf8');
const template = () => read('index.html');
const scripts = () => [...template().matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => match[1]);
const audioTypes = { '.mp3':'mpeg', '.wav':'wav', '.ogg':'ogg', '.m4a':'mp4', '.aac':'aac', '.webm':'webm' };

function runtime() {
  const context = vm.createContext({});
  for (const name of scripts()) {
    if (name === 'engine/player.js') continue;
    vm.runInContext(read(name),context,{ filename:name });
  }
  return context.Cartoon;
}
function load(input = 'transformer-01') {
  const name = /^[a-z0-9][a-z0-9-]*$/.test(input) ? path.join(root,'stories',input + '.json') : path.resolve(input);
  const story = JSON.parse(fs.readFileSync(name,'utf8'));
  runtime().compile(story);
  for (const [id,relative] of Object.entries(story.audio ?? {})) {
    if (relative.startsWith('data:')) continue;
    const file = path.resolve(root,relative);
    const assets = path.join(root,'assets') + path.sep;
    if (!file.startsWith(assets) || !audioTypes[path.extname(file).toLowerCase()] ||
        !fs.existsSync(file) || !fs.realpathSync(file).startsWith(assets) || !fs.statSync(file).isFile()) {
      throw new Error('audio.' + id + ': відсутній або непідтримуваний ресурс ' + relative);
    }
  }
  return story;
}
function inlineAudio(assets = {}) {
  return Object.fromEntries(Object.entries(assets).map(([id,relative]) => {
    if (relative.startsWith('data:')) return [id,relative];
    const type = audioTypes[path.extname(relative).toLowerCase()];
    const data = fs.readFileSync(path.join(root,relative)).toString('base64');
    return [id,'data:audio/' + type + ';base64,' + data];
  }));
}
module.exports = { root, read, template, runtime, load, inlineAudio };
