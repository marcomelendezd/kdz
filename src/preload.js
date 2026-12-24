const{contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('escritorio',{guardar:(n,b)=>ipcRenderer.invoke('guardar',n,b),alHaberNueva:f=>ipcRenderer.on('nueva',(_,v)=>f(v)),descargaNueva:()=>ipcRenderer.send('descargaNueva'),alAbrir:f=>{ipcRenderer.on('abrir',(_,n,b)=>f(n,b));ipcRenderer.send('listo')}});
