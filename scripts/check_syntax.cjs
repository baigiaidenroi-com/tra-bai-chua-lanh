'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');const root=path.resolve(__dirname,'..');let count=0;
for(const dir of ['backend','frontend']) for(const file of fs.readdirSync(path.join(root,dir)).filter(f=>/\.(js|gs)$/.test(f))) {
 const text=fs.readFileSync(path.join(root,dir,file),'utf8');new vm.Script(text,{filename:dir+'/'+file});count++;
}
for(const dir of ['.', 'scripts', 'tests']) {
 const fullDir=path.join(root,dir);
 if(!fs.existsSync(fullDir)) continue;
 for(const file of fs.readdirSync(fullDir).filter(f=>/\.cjs$/.test(f))) {
  const text=fs.readFileSync(path.join(fullDir,file),'utf8');new vm.Script('(function(exports,require,module,__filename,__dirname){'+text+'\n})', {filename:(dir==='.'?'':dir+'/')+file});count++;
 }
}
for(const file of ['index.html','sandbox.html']) {
 const text=fs.readFileSync(path.join(root,file),'utf8');let i=0;
 for(const m of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1],{filename:file+':'+(++i)});
}
console.log('Syntax PASS: '+count+' source modules (GS/JS/CJS) and 2 HTML bundles.');
