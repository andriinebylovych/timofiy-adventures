import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const source=fileURLToPath(new URL('.',import.meta.url));
const read=file=>readFileSync(resolve(source,file),'utf8');

// All output stays in the caller's one game directory. No catalog or engine changes.
export function buildCartoonCat(outputDirectory){
  const model=read('model.js').replace(/^export /gm,'');
  const scene=read('scene.js').replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
  const voices=read('voices.js').replace(/^export /gm,'');
  const app=read('game.js').replace(/^import .*;\n/gm,'');
  const links=`<div><a class="offline" id="catalogLink" href="../index.html">Меню ігор</a><a class="offline" id="saveGameLink" href="./index.html" download="Cartoon_Cat_Escape.html">Зберегти для дороги з голосом</a></div>`;
  const script=`(()=>{\nconst {Chase,ESCAPE_DISTANCE}=(()=>{${model}\nreturn {Chase,ESCAPE_DISTANCE};})();\nconst {createScene}=(()=>{${scene}\nreturn {createScene};})();\n${voices}\n${app}\ndocument.getElementById('catalogLink').hidden=location.protocol==='file:'&&!location.pathname.endsWith('/cartoon-cat/index.html');\ndocument.getElementById('saveGameLink').hidden=location.protocol==='file:';\n})();`.replace(/<\/script/gi,'<\\/script');
  const image=readFileSync(resolve(source,'assets/cartoon-cat.svg')).toString('base64');
  const html=read('index.html')
    .replace('<html lang="uk">','<html lang="uk" data-offline="true">')
    .replace(/<link rel="stylesheet" href="\.\/style\.css[^\"]*">/,()=>`<style>${read('style.css')}</style>`)
    .replace('src="./assets/cartoon-cat.svg"',`src="data:image/svg+xml;base64,${image}"`)
    .replace(/<a class="offline" id="offlineLink"[^]*?<\/a>/,()=>`<a id="offlineLink" hidden></a>${links}`)
    .replace(/<script type="module" src="\.\/game\.js[^\"]*"><\/script>/,()=>`<script>${script}</script>`);
  mkdirSync(outputDirectory,{recursive:true});
  const output=resolve(outputDirectory,'index.html');writeFileSync(output,html);return output;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  console.log(buildCartoonCat(resolve(process.argv[2]??resolve(source,'../../dist/pages/cartoon-cat'))));
}
