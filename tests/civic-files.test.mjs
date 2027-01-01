import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
test('all upload templates use the shared picker or a hidden custom input',()=>{
  const files=['worker.js',...['public','functions'].flatMap(dir=>readdirSync(dir,{recursive:true})
    .filter(file=>/\.(html|js|mjs)$/.test(file)).map(file=>dir+'/'+file))];
  const exposed=[];
  for(const file of files){
    const source=readFileSync(file,'utf8');
    for(const match of source.matchAll(/<input\b[^>]*\btype\s*=\s*["']?file\b[^>]*>/gi)){
      if(/\shidden(?:\s|>|=)|class=["'][^"']*\bhidden\b/.test(match[0])) continue;
      if(!source.slice(0,match.index).endsWith('<span class="civic-files"><span class="file-action">')) exposed.push(file);
    }
  }
  assert.deepEqual(exposed,[]);
});
