/* Comprobación rápida: la sintaxis de todos los .js y que existan los archivos que pide index.html */
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const raiz=path.join(__dirname,'..'),web=path.join(raiz,'src/web');let mal=0;
const js=[...['main.js','preload.js'].map(f=>path.join(raiz,'src',f)),...fs.readdirSync(path.join(web,'js')).map(f=>path.join(web,'js',f))];
for(const f of js){const r=spawnSync(process.execPath,['--check',f],{encoding:'utf8'});if(r.status){mal++;console.error(r.stderr)}}
const html=fs.readFileSync(path.join(web,'index.html'),'utf8');
for(const[,u]of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g))if(!/^https?:/.test(u)&&!fs.existsSync(path.join(web,u))){mal++;console.error('Falta '+u)}
console.log(mal?mal+' errores':js.length+' archivos correctos');process.exit(mal?1:0);
