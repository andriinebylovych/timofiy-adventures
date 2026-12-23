import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Script} from 'node:vm';
import {buildCartoonCat} from '../build.mjs';
import {VOICE_CLIPS} from '../voices.js';
import {GRAB_SECONDS,CAPTURE_SECONDS} from '../model.js';

test('export plays from one HTML with embedded voices and a catalog link',()=>{
  const directory=mkdtempSync(join(tmpdir(),'cartoon-cat-build-'));
  try{
    const output=buildCartoonCat(directory),html=readFileSync(output,'utf8');
    assert.match(html,/data-offline="true"/);
    assert.match(html,/id="catalogLink" href="\.\.\/index\.html"/);
    assert.match(html,/download="Cartoon_Cat_Escape.html"/);
    assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+rel="stylesheet"|<img[^>]+src="\.\//);
    const script=html.match(/<script>([^]*?)<\/script>/)?.[1];assert.ok(script);new Script(script);
    for(const clip of Object.values(VOICE_CLIPS)){assert.ok(Buffer.from(clip.audio,'base64').length>1000);assert.ok(clip.duration>0);assert.ok(html.includes(clip.audio));assert.ok(html.includes(clip.text));}
    assert.equal(VOICE_CLIPS.catch.text,'Поні, нас піймали.');
    assert.ok(VOICE_CLIPS.catch.duration<CAPTURE_SECONDS-GRAB_SECONDS-.2,'the full line must fit before game over');
    assert.doesNotMatch(script,/from '\.\//);
  }finally{rmSync(directory,{recursive:true,force:true});}
});
