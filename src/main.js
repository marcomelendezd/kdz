/* KDZ · programa de escritorio */
const{app,BrowserWindow,ipcMain,dialog,protocol,net,Menu,shell,session}=require('electron'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const WEB=path.join(__dirname,'web'),INI='kdzapp://app/index.html';
protocol.registerSchemesAsPrivileged([{scheme:'kdzapp',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
if(process.env.KDZ_DATOS)app.setPath('userData',process.env.KDZ_DATOS);
app.setAppUserModelId('app.kdz.esquemas');
let win=null,lista=false,cola=[];
const deArgs=a=>a.slice(1).filter(x=>!x.startsWith('-')&&/\.(kdz|cad|cade)$/i.test(x));
function abre(f){try{const s=fs.statSync(f);if(!s.isFile()||s.size>8e6)throw Error('El archivo es demasiado grande.');const d=[path.basename(f),new Uint8Array(fs.readFileSync(f))];lista?win.webContents.send('abrir',...d):cola.push(d)}catch(e){dialog.showErrorBox('KDZ','No se ha podido abrir '+path.basename(f))}}
if(!app.requestSingleInstanceLock())app.quit();else{
app.on('second-instance',(_,argv,cwd)=>{if(!win)return;if(win.isMinimized())win.restore();win.focus();deArgs(argv).forEach(f=>abre(path.resolve(cwd,f)))});
const mia=e=>e.senderFrame?.url.startsWith('kdzapp://app/');
let carpeta=null;
ipcMain.handle('guardar',async(e,n,b)=>{if(!mia(e)||!(b instanceof Uint8Array))return false;n=path.basename(String(n));const x=path.extname(n).slice(1),N={kdz:'Proyecto de KDZ',cad:'Archivo de CADe SIMU',pdf:'Documento PDF'}[x];if(!N)return false;
 const r=await dialog.showSaveDialog(win,{defaultPath:path.join(carpeta||app.getPath('documents'),n),filters:[{name:N,extensions:[x]}]});if(r.canceled||!r.filePath)return false;await fs.promises.writeFile(r.filePath,b);carpeta=path.dirname(r.filePath);return true});
/* aviso de versión nueva: mira la última publicada en GitHub. Sin repositorio en package.json no hace nada */
const REPO=process.env.KDZ_REPO||require('../package.json').repositorio||'',API=process.env.KDZ_API||'https://api.github.com',mayor=(a,b)=>{const[x,y]=[a,b].map(v=>String(v).replace(/^v/i,'').split('.').map(n=>parseInt(n)||0));for(let i=0;i<3;i++)if((x[i]||0)!=(y[i]||0))return(x[i]||0)>(y[i]||0);return false};let urlN='';
async function mira(){if(!/^[\w.-]+\/[\w.-]+$/.test(REPO))return;try{const r=await net.fetch(`${API}/repos/${REPO}/releases/latest`,{headers:{accept:'application/vnd.github+json'}});if(!r.ok)return;const j=await r.json();if(!mayor(j.tag_name,require('../package.json').version))return;urlN=`https://github.com/${REPO}/releases/latest`;win?.webContents.send('nueva',String(j.tag_name).replace(/^v/i,'').slice(0,20))}catch{}}
ipcMain.on('descargaNueva',e=>{if(mia(e)&&urlN)shell.openExternal(urlN)});
ipcMain.on('listo',e=>{if(!mia(e))return;lista=true;cola.splice(0).forEach(d=>win.webContents.send('abrir',...d));mira()});
app.whenReady().then(()=>{
 protocol.handle('kdzapp',q=>{const u=new URL(q.url),f=path.normalize(path.join(WEB,decodeURIComponent(u.pathname)));if(u.host!='app'||!f.startsWith(WEB+path.sep))return new Response('',{status:404});return net.fetch(pathToFileURL(f).toString())});
 session.defaultSession.setPermissionRequestHandler((w,p,cb)=>cb(p=='persistent-storage'||p=='clipboard-sanitized-write'));
 Menu.setApplicationMenu(null);
 win=new BrowserWindow({width:1400,height:860,minWidth:900,minHeight:560,backgroundColor:'#000000',title:'KDZ',...(process.platform=='win32'?{titleBarStyle:'hidden',titleBarOverlay:{color:'#000000',symbolColor:'#ffffff',height:40}}:{}),icon:path.join(WEB,'icons/512.png'),show:false,webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false}});
 win.maximize();win.once('ready-to-show',()=>win.show());
 win.webContents.on('will-navigate',(e,u)=>{if(u!=INI)e.preventDefault()});win.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))shell.openExternal(url);return{action:'deny'}});
 win.on('close',()=>session.defaultSession.flushStorageData());
 deArgs(process.argv).forEach(f=>abre(path.resolve(f)));win.loadURL(INI)});
app.on('window-all-closed',()=>app.quit());}
