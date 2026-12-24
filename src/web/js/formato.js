/* KDZ · formato de archivo .kdz, versión 1
   Bytes  0-7   firma: 89 4B 44 5A 0D 0A 1A 0A  («‰KDZ» y saltos: detecta copias en modo texto)
          8-9   versión del formato (entero de 16 bits, el byte bajo primero)
          10    compresión: 0 ninguna, 1 deflate
          11    reservado, 0
          12-15 tamaño del contenido sin comprimir
          16-19 CRC-32 del contenido sin comprimir
          20-   contenido: el proyecto en JSON, UTF-8 */
const KF=[0x89,75,68,90,13,10,26,10],KV=1;
const tubo=async(b,t)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
const esKdz=b=>b.length>=20&&KF.every((x,i)=>b[i]==x);
async function aKdz(d){const j=new TextEncoder().encode(JSON.stringify({programa:'KDZ',guardado:new Date().toISOString(),...d}));let c=j,m=0;try{c=await tubo(j,new CompressionStream('deflate-raw'));m=1}catch{}
 const o=new Uint8Array(20+c.length),v=new DataView(o.buffer);o.set(KF);v.setUint16(8,KV,true);o[10]=m;v.setUint32(12,j.length,true);v.setUint32(16,crc(j),true);o.set(c,20);return o}
async function deKdz(b){const v=new DataView(b.buffer,b.byteOffset,b.byteLength),z=v.getUint32(12,true);if(v.getUint16(8,true)>KV)throw Error('Este archivo se guardó con una versión más nueva de KDZ. Actualiza KDZ para abrirlo.');if(b[10]>1||z>4e7)throw Error('El archivo .kdz está dañado.');
 let j;try{j=b[10]?await tubo(b.subarray(20),new DecompressionStream('deflate-raw')):b.subarray(20)}catch{throw Error('El archivo .kdz está dañado o incompleto.')}
 if(j.length!=z||crc(j)!=v.getUint32(16,true))throw Error('El archivo .kdz está dañado o incompleto.');return JSON.parse(new TextDecoder().decode(j))}
/* saca el primer esquema de un .zip, para abrir directamente lo que se descarga comprimido */
async function deZip(b){const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!=0x06054b50)e--;if(e<0)throw Error('El .zip está dañado.');let p=v.getUint32(e+16,true);
 for(let i=v.getUint16(e+10,true);i--&&p+46<=b.length&&v.getUint32(p,true)==0x02014b50;){const m=v.getUint16(p+10,true),cz=v.getUint32(p+20,true),uz=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),h=v.getUint32(p+42,true),n=new TextDecoder().decode(b.subarray(p+46,p+46+nl));
  if(/\.(kdz|cade?|json)$/i.test(n)&&!n.startsWith('__MACOSX')&&uz<4e7&&(m==0||m==8)){const s=h+30+v.getUint16(h+26,true)+v.getUint16(h+28,true),c=b.subarray(s,s+cz);return{n:n.split('/').pop(),b:m?await tubo(c,new DecompressionStream('deflate-raw')):c.slice()}}
  p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}throw Error('El .zip no contiene ningún esquema .kdz ni .cad.')}
