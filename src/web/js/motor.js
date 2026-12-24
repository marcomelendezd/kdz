/* KDZ · estado del documento y motor de simulación */
/* ================= ESTADO ================= */
/* selección: ms guarda los ids; sel es el único elegido, o null si hay varios */
Object.defineProperty(window,'sel',{get:()=>ms.size==1?[...ms][0]:null,set:v=>{ms=new Set(v?[v]:[])}});
let doc={c:[],w:[]},hist=[],fut=[],last='',ms=new Set,V={x:0,y:0,k:1},S=null,place=null,ghost=null,link=null,meter=false,probes=[],size=[0,0],cat=0;
/* hojas: hj es la hoja visible; cada aparato lleva su hoja en h (0 si no está) */
let hj=0;const enH=c=>(c.h||0)==hj,cH=()=>doc.c.filter(enH),wH=()=>{const s=new Set(cH().map(c=>c.id));return doc.w.filter(w=>s.has(w.a[0]))},ponH=c=>{if(hj)c.h=hj;return c};
const C=id=>doc.c.find(c=>c.id==id),uid=()=>'i'+Math.random().toString(36).slice(2,8);
/* orientación c.o: 0..3 cuartos de vuelta a la derecha; +4 si antes se refleja en horizontal */
const giro=([x,y],r)=>{if(r&4)x=-x;for(let i=r&3;i--;)[x,y]=[-y||0,x];return[x||0,y||0]};
const compo=(g2,g1)=>((g1^g2)&4)|(((g2&3)+(g2&4?-(g1&3):(g1&3))+4)&3),inver=g=>g&4?g:(4-g)&3,gbox=(b,r)=>{const a=giro([b[0],b[1]],r),c=giro([b[2],b[3]],r);return[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[0],c[0]),Math.max(a[1],c[1])]};
/* caja sin girar; la de un texto depende de su letra */
const lapiz=document.createElement('canvas').getContext('2d'),LB=c=>{if(c.t!='txt')return D[c.t].b;const z=c.fs||16,l=(c.d||'Texto').split('\n');lapiz.font=`${+c.cu?'italic ':''}${+c.ne?700:400} ${z}px ${LET[c.ff]?.[1]||LET.sans[1]}`;const w=Math.max(z,...l.map(t=>lapiz.measureText(t).width)),x=c.al=='ce'?-w/2:c.al=='de'?-w:0;return[x-3,-z*.75,x+w+3,(l.length-1)*z*1.25+z*.75]};
const BB=(c,v)=>{const d=D[c.t],b=gbox(v&&d.v||LB(c),c.o||0);return[c.x+b[0],c.y+b[1],c.x+b[2],c.y+b[3]]},TT=(c,i)=>{const t=D[c.t].t[i],[x,y]=giro(t,c.o||0),[e,d]=giro([0,t[2]],c.o||0);return{x:c.x+x,y:c.y+y,d,e}};
/* número de borne: el puesto a mano (c.nb) o el del catálogo */
const BN=(c,i)=>c.nb?.[i]??D[c.t].t[i][3];
const TP=e=>TT(C(e[0]),e[1]);
/* recorrido de un hilo. w.p: puntos puestos a mano; w.m: altura del tramo horizontal; si no hay nada, automático */
const medio=(p,dp,q,dq)=>{if(!dp)return dq?p:q;if(!dq)return q;if(dp==dq)return dp<0?Math.min(p,q)-20:Math.max(p,q)+20;const[u,l]=dp>0?[p,q]:[q,p];return u<l?Math.round((u+l)/20)*10:u+20};
function camino(w){const a=TP(w.a),b=TP(w.b);let q;if(w.p)q=w.p;else if(w.m!=null)q=[[a.x,w.m],[b.x,w.m]];else if(!a.e&&!b.e){if(a.x==b.x)q=[];else{const m=medio(a.y,a.d,b.y,b.d);q=[[a.x,m],[b.x,m]]}}else if(!a.d&&!b.d){if(a.y==b.y)q=[];else{const m=medio(a.x,a.e,b.x,b.e);q=[[m,a.y],[m,b.y]]}}else q=[a.d?[a.x,b.y]:[b.x,a.y]];
 const P=[[a.x,a.y]],L=[...q,[b.x,b.y]];L.forEach((t,i)=>{const u=P.at(-1);if(u[0]!=t[0]&&u[1]!=t[1])P.push(i==L.length-1&&L.length>1?(b.e?[u[0],t[1]]:[t[0],u[1]]):a.e&&!i?[t[0],u[1]]:[u[0],t[1]]);P.push([...t])});
 for(let i=1;i<P.length-1;){const[u,v,z]=[P[i-1],P[i],P[i+1]];if(u[0]==v[0]&&v[0]==z[0]||u[1]==v[1]&&v[1]==z[1]){P.splice(i,1);if(i>1)i--}else i++}
 for(let i=1;i<P.length&&P.length>2;)P[i][0]==P[i-1][0]&&P[i][1]==P[i-1][1]?P.splice(i==P.length-1?i-1:i,1):i++;return P}
const segs=w=>{const P=camino(w);return P.slice(1).map((p,i)=>[...P[i],...p])};
/* ================= MOTOR DE SIMULACIÓN =================
   Cada potencial tiene un sistema (s). Solo hay tensión entre potenciales del mismo sistema. */
const FIX={L1:{s:'R',a:1,V:400},L2:{s:'R',a:2,V:400},L3:{s:'R',a:3,V:400},N:{s:'R',a:0,V:400},PE:{s:'R',a:-1,V:400},P:{s:'D',pol:1,V:24,dc:1},M:{s:'D',pol:0,V:24,dc:1}};
const vv=(k,l)=>{const a=S.P[k],b=S.P[l];if(!a||!b||k==l||a.s!=b.s)return 0;if(a.pol!=null)return a.pol!=b.pol?a.V:0;if(a.a>0&&b.a>0)return a.a!=b.a?a.V:0;return a.a>0||b.a>0?230:0};
/* salidas generadas por un equipo: [borne, sufijo, datos] */
const outs=c=>{const d=D[c.t],n=S.on[c.id];if(d.out)return d.out(c,n||24).map(([t,s,i])=>[t,s,{...i,s:c.id}]);if(d.k=='vf'){const b=c.t=='vf'?7:6,z=c.t=='vf'?3:2,r=S.dr[c.id],q=r<0?[1,3,2]:[1,2,3];return[...[0,1,2].map(i=>[b+i,'u'+i,{a:q[i],V:400,hz:c.hz,s:c.id,off:!r}]),[z,'P',{pol:1,V:24,dc:1,s:c.id+'c'}],[z+3,'M',{pol:0,V:24,dc:1,s:c.id+'c'}]]}if(d.k=='vcc')return[[5,'P1',{pol:1,V:Math.round(c.u*c.pc/100),dc:1,s:c.id,off:!S.dr[c.id]}],[6,'M1',{pol:0,V:Math.round(c.u*c.pc/100),dc:1,s:c.id,off:!S.dr[c.id]}],[2,'P',{pol:1,V:24,dc:1,s:c.id+'c'}],[4,'M',{pol:0,V:24,dc:1,s:c.id+'c'}]];return[]};
const raw=(c,i)=>{const g=c.g,d=D[c.t];switch(d.k){case'q':case'dif':case'sec':case'pb':case'se':case'qax':return!!S.man[g];case's3':return S.man[g]||0;case'aux':return!!S.act[g];case'tim':return!!S.done[g];case'thc':case'th':return!!S.trip[g];case'det':return!!S.on[c.id]&&(d.rx?doc.c.some(e=>e.t=='emi'&&e.g==g&&S.on[e.id])&&!S.man[g]:!!S.man[g]);case'ssr':return!!S.on[c.id];case'plc':return!!S.on[c.id]&&!!S.pl[c.id]?.q[i]}return false};
const pc=(c,p)=>{const k=D[c.t].k,av=S.av;if(av&&av.c==c.id&&av.p!=null&&D[c.t].p[av.p]==p)return av.k=='pegado';if(k=='th'||k=='res'||k=='jun')return true;if(k=='s3')return raw(c)==p[3];if(k=='det')return!!S.on[c.id]&&raw(c)!=!!p[2];return!!raw(c,p[3])!=!!p[2]};
function edges(all,nr){const E=[];for(const w of doc.w)if(S?.av?.w!=w.id)E.push([w.a.join(':'),w.b.join(':'),null,1,null,w]);
 for(const c of doc.c){const d=D[c.t],i=c.id+':';if(d.k=='src')d.t.forEach((t,j)=>E.push([i+j,'S:'+(t[4]||c.u),null,1]));else if(d.k=='lbl')E.push([i+0,'G:'+c.g,null,1]);
  if(d.p&&!(nr&&d.k=='res'))for(const p of d.p){const cl=pc(c,p);if(cl||all)E.push([i+p[0],i+p[1],c,cl,p])}
  if(['pow','vf','vcc'].includes(d.k))for(const[t,s,o]of outs(c)){const cl=!!S.on[c.id]&&!o.off;if(o.at!=null)o.a=S.at?.[c.id]?.[o.at]||o.at+1;if(cl||all)E.push([i+t,'S:'+c.id+s,c,cl]);S.P[c.id+s]=o}}return E}
function nets(nr){S.P={...FIX};const P={},f=k=>{while((P[k]??=k)!=k)k=P[k]=P[P[k]];return k};for(const[a,b]of edges(0,nr))P[f(a)]=f(b);const R={};for(const s in S.P)if(P['S:'+s]||has(FIX,s))(R[f('S:'+s)]??=[]).push(s);return{R,f,src:k=>R[f(k)]||[]}}
const nv=(c,i,j)=>{let m=0;for(const a of S.N.src(c.id+':'+i))for(const b of S.N.src(c.id+':'+j))m=Math.max(m,vv(a,b));return m};
const dcv=(c,i,j)=>{for(const a of S.N.src(c.id+':'+i))for(const b of S.N.src(c.id+':'+j)){const v=vv(a,b);if(v)return S.P[a].dc?(S.P[a].pol?v:-v):0}return 0};
function tri(c,ix){const L=ix.map(i=>S.N.src(c.id+':'+i).filter(k=>S.P[k].a>0));let n=0;for(const s of new Set(L.flat().map(k=>S.P[k].s))){const o=L.map(l=>l.find(k=>S.P[k].s==s)).map(k=>k?S.P[k].a:0),u=new Set(o.filter(Boolean)).size;if(u==3){const p=S.P[L[0].find(k=>S.P[k].s==s)];return{on:1,n:3,o,dir:(o[1]-o[0]+3)%3==1?1:-1,V:p.V,hz:p.hz||50}}n=Math.max(n,u)}return{n}}
let DC={};
function dij(from,own){const key=from+'|'+own;if(DC[key])return DC[key];if(!DC.A){DC.A={};for(const[a,b,c,cl,p]of edges(1)){(DC.A[a]??=[]).push([b,c,cl,p]);(DC.A[b]??=[]).push([a,c,cl,p])}}
 const d={[from]:0},p={},q=new Set([from]);while(q.size){let k=null;for(const i of q)if(k==null||d[i]<d[k])k=i;q.delete(k);if(k!=from&&k.startsWith('S:'))continue;for(const[n,c,cl,po]of DC.A[k]||[]){const w=cl?.001:c.g==own?3:1;if(d[n]==null||d[k]+w<d[n]-1e-9){d[n]=d[k]+w;p[n]=[k,c,cl,po];q.add(n)}}}
 return DC[key]={d,path:k=>{const o=[];while(p[k]){if(p[k][1])o.push(p[k].slice(1));k=p[k][0]}return o.reverse()}}}
const pn=k=>SRC[k]||(S.P[k]?.a?'fases de salida':S.P[k]?.pol?'+':'−');
function shortCheck(N){for(const r in N.R){const l=N.R[r];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const np=l.includes('N')&&l.includes('PE')&&[l[i],l[j]].sort().join()=='N,PE',v=vv(l[i],l[j]);if(!v&&!np)continue;
  DC={};const pt=dij('S:'+l[i]).path('S:'+l[j]).filter(e=>e[1]).map(e=>e[0]),pe=l[i]=='PE'||l[j]=='PE',df=pe&&pt.find(c=>D[c.t].k=='dif'),q=df||(!np&&pt.filter(c=>D[c.t].k=='q').at(-1)),a=S.P[l[i]].a>0&&S.P[l[j]].a>0&&!has(FIX,l[i]),t=np?'neutro y tierra unidos aguas abajo':a?'cortocircuito a la salida del equipo':`cortocircuito entre ${pn(l[i])} y ${pn(l[j])}`;
  if(q){S.man[q.g]=false;S.qt[q.g]=t;return 1}if(np)continue;S.fault=t[0].toUpperCase()+t.slice(1)+' sin ninguna protección en medio';S.act={};S.done={};S.on={};S.dr={};return 2}}return 0}
const REL=c=>D[c.t].r;
function val(c){const d=D[c.t];if(S.av?.k=='bobina'&&S.av.c==c.id&&d.k=='load')return false;switch(d.k){case'load':return nv(c,0,1)==c.u;case'fas':{const t=tri(c,[0,1,2]);return d.enc?!!t.on:t.dir==1}case'pow':if(d.pw=='3'){const t=tri(c,[0,1,2]);if(t.on)(S.at??={})[c.id]=t.o;return!!t.on}if(d.pw=='r')return nv(c,0,1);return nv(c,0,1)==c.u;case'vf':return c.t=='vf'?!!tri(c,[0,1,2]).on:nv(c,0,1)==230;case'vcc':return nv(c,0,1)==230;case'ssr':return nv(c,...d.cx)==c.u;case'det':return dcv(c,0,2)==24;case'plc':return dcv(c,...d.pi)==24;case'eq':return d.pw2[0]<0||d.pw2[1]<0?undefined:dcv(c,...d.pw2)==24}}
const drv=c=>{const k=D[c.t].k;if(!S.on[c.id])return 0;if(k=='vcc')return nv(c,3,4)==24?1:0;const z=c.t=='vf'?3:2,f=nv(c,z+1,z+3)==24,r=nv(c,z+2,z+3)==24;return f==r?0:f?1:-1};
function step(now){if(S.fault)return;S.osc='';const cn={};const due=(id,ms)=>now-(S.tm[id]??now)>=ms;
 for(let n=0;n<3000;n++){S.N=nets();const sh=shortCheck(S.N);if(sh==2)return;if(sh)continue;let ch=null;
  for(const c of doc.c){const d=D[c.t],v=val(c);if(v===undefined)continue;
   if((S.on[c.id]||0)!=(v||0)){S.on[c.id]=v;ch=c;const g=c.g,r=d.r;
    if(r=='c')S.act[g]=doc.c.some(o=>o.g==g&&REL(o)=='c'&&S.on[o.id]);if(r=='ton'||r=='bli'){S.act[g]=v;S.done[g]=r=='bli'&&v;S.tm[c.id]=now}if(r=='tof'){S.act[g]=v;S.tm[c.id]=now;if(v)S.done[g]=true}if(r=='imp'&&v)S.act[g]=!S.act[g];if(r=='cnt'&&v){S.cn[g]=(S.cn[g]||0)+1;S.act[g]=S.cn[g]>=c.n}break}
   if(d.k=='vf'||d.k=='vcc'){const q=drv(c);if((S.dr[c.id]||0)!=q){S.dr[c.id]=q;ch=c;break}}
   if(d.r=='cnt'&&S.cn[c.g]&&nv(c,2,3)==c.u){S.cn[c.g]=0;S.act[c.g]=false;ch=c;break}
   if(d.r=='ton'&&v&&!S.done[c.g]&&due(c.id,c.s*1000)||d.r=='tof'&&!v&&S.done[c.g]&&due(c.id,c.s*1000)){S.done[c.g]=d.r=='ton';ch=c;break}
   if(d.r=='bli'&&v&&due(c.id,c.s*1000)){S.done[c.g]=!S.done[c.g];S.tm[c.id]=now;ch=c;break}}
  if(!ch)return;if((cn[ch.id]=(cn[ch.id]||0)+1)>8){S.osc=ch.g;return}}}
/* PLC: un ciclo de programa */
const rd=(p,a)=>{const n=+a.slice(3);return a[0]=='I'?!!p.i[n]:a[0]=='Q'?!!p.q[n]:a[0]=='M'?!!p.m[a]:a[0]=='T'?!!p.t[a]?.q:!!p.c[a]?.q};
const rung=(p,r)=>r.g.every(g=>g.some(c=>rd(p,c.a)!=!!c.nc));
function scan(now){let ch=0;for(const c of doc.c){const d=D[c.t];if(d.k!='plc')continue;if(!S.on[c.id]){if(S.pl[c.id]){delete S.pl[c.id];ch=1}continue}const p=S.pl[c.id]??={i:[],q:[],m:{},t:{},c:{}},old=JSON.stringify(p.q);
  for(let i=0;i<d.ni;i++)p.i[i]=Math.abs(dcv(c,d.i0+i,d.ic))==24;const wr=(a,v)=>a[0]=='Q'?p.q[+a.slice(3)]=v:p.m[a]=v;
  for(const r of c.pg){const v=rung(p,r),{k,a}=r.o;if(k=='=')wr(a,v);else if(k=='S'){if(v)wr(a,true)}else if(k=='R'){if(v)a[0]=='C'?p.c[a]={n:0,q:false,l:p.c[a]?.l}:wr(a,false)}else if(k=='TON'){const t=p.t[a]??={};if(!v)p.t[a]={};else{t.s??=now;t.q=now-t.s>=r.o.p*1000}}else if(k=='CTU'){const t=p.c[a]??={n:0};if(v&&!t.l)t.n++;t.l=v;t.q=t.n>=r.o.p}}
  if(JSON.stringify(p.q)!=old)ch=1}return ch}
/* motores */
function motor(c){const m=D[c.t].m,on=(t,x,sp=1)=>({on:1,dir:t.dir,sp:sp*(t.hz||50)/50,x:x+(t.hz&&t.hz!=50?` a ${t.hz} Hz`:'')+(t.V&&t.V<400?`, tensión reducida (${t.V} V)`:'')}),f=(i,N=S.N)=>N.f(c.id+':'+i),pe=S.N.src(c.id+':'+D[c.t].t.findIndex(t=>t[3]=='PE')).includes('PE'),G=t=>t.dir>0?'Gira a derechas':'Gira a izquierdas';let r={},t;if(S.av?.k=='bobina'&&S.av.c==c.id)return{w:'Tiene un devanado cortado.'};
 const miss=t=>t.n==2||t.n==1?`Solo le llega${t.n>1?'n':''} ${t.n} fase${t.n>1?'s distintas':''}: no arranca y se quemaría.`:'';
 if(m=='t'){t=tri(c,[0,1,2]);r=t.on?on(t,G(t)):{w:miss(t)};if(t.on){const N0=S.N,b=nets(1);S.N=b;if(!tri(c,[0,1,2]).on)r.x+=', con resistencias';S.N=N0;}}
 if(m=='6'){t=tri(c,[0,1,2]);const t2=tri(c,[4,5,6]),jn=(a,b,d)=>f(a)==f(b)&&f(b)==f(d);if(t.on&&jn(4,5,6))r=on(t,G(t)+' en estrella',.6);else if(t2.on&&jn(0,1,2))r=on({...t2,dir:tri(c,[5,6,4]).dir},'En estrella',.6);else if(t.on&&nv(c,0,5)==t.V&&nv(c,1,6)==t.V&&nv(c,2,4)==t.V)r=on(t,G(t)+' en triángulo');else r={w:t.on?'Le llega tensión, pero falta cerrar la estrella o el triángulo en U2, V2 y W2.':miss(t)}}
 if(m=='dah'||m=='2v'){t=tri(c,[0,1,2]);const h=tri(c,[4,5,6]),jn=f(0)==f(1)&&f(1)==f(2);if(t.on&&h.on)r={w:'Están alimentadas las dos velocidades a la vez.'};else if(t.on)r=on(t,G(t)+', velocidad lenta',.5);else if(h.on&&(m=='2v'||jn))r=on(h,G(h)+', velocidad rápida');else r={w:h.on?'Para la velocidad rápida hay que unir 1U, 1V y 1W.':miss(t)||miss(h)}}
 if(m=='rb'){t=tri(c,[0,1,2]);if(!t.on)r={w:miss(t)};else{const N0=nets(1),j=N=>f(4,N)==f(5,N)&&f(5,N)==f(6,N);r=j(N0)?on(t,G(t)):j(S.N)?on(t,G(t)+', con resistencias rotóricas',.5):{w:'El rotor está abierto: une K, L y M, directamente o con resistencias.'};nets()}}
 if(m=='1')r=nv(c,0,1)==c.u?{on:1,dir:1,sp:1,x:'En marcha'}:{};
 if(m=='1a'){const a=nv(c,0,1)==c.u,b=nv(c,3,4)==c.u;r=a&&b?{on:1,dir:f(0)==f(3)?1:-1,sp:1}:{w:a?'Falta alimentar el devanado auxiliar Z1-Z2: no arranca.':''};if(r.on)r.x=G(r)}
 if(m=='cc'||m=='cs'){const a=dcv(c,0,1),e=m=='cs'?dcv(c,2,3):1;if(a&&Math.abs(a)<=c.u&&e){r={on:1,dir:Math.sign(a*e),sp:Math.abs(a)/c.u};r.x=G(r)+(r.sp<1?` al ${Math.round(r.sp*100)} %`:'')}else r={w:a&&!e?'Falta alimentar la excitación E1-E2.':a?`Le llegan ${Math.abs(a)} V y es de ${c.u} V.`:nv(c,0,1)?'Le llega alterna y es de continua.':''}}
 r.pe=m=='cc'||m=='cs'||pe;return r}
const stOf=c=>{const d=D[c.t];if(!S)return{v:false};if(S.fault&&!['q','dif','sec'].includes(d.k))return{v:false};if(d.k=='mot')return S.M[c.id]||{};return{v:raw(c),on:S.on[c.id]&&(!d.bk||Math.floor(performance.now()/500)%2),on2:S.dr[c.id],tr:S.trip[c.g],pl:S.pl[c.id]}};
/* explicación de por qué no entra */
const says=(c,p)=>{const d=D[c.t],g=c.g,nc=p?.[2];switch(d.k){case'q':case'dif':return S.qt[g]?`${g} ha disparado`:`${g} está abierto`;case'sec':return`${g} está abierto`;case'pb':return nc?`${g} está pulsado`:`falta pulsar ${g}`;case'se':return nc?(c.t=='es'?`la seta ${g} está enclavada`:`${g} está accionado`):`falta accionar ${g}`;case's3':return`${g} no está en la posición ${p[3]}`;case'thc':return S.trip[g]?`el térmico ${g} ha saltado`:`el térmico ${g} no ha saltado`;case'qax':return nc?`${g} está cerrado`:`${g} está abierto`;case'aux':return nc?`un contacto NC de ${g} está abierto porque ${g} está activo`:`${g} está en reposo`;case'tim':return nc?`el contacto temporizado de ${g} ha abierto`:S.act[g]?`${g} aún está contando`:`${g} no está activado`;case'det':return!S.on[c.id]?`${g} no tiene alimentación`:nc?`${g} está detectando`:d.rx?`${g} no recibe el haz`:`${g} no detecta nada`;case'ssr':return`${g} no tiene orden de marcha`;case'plc':return S.on[c.id]?`la salida Q0.${p[3]} de ${g} está apagada`:`${g} no tiene alimentación`;case'vf':case'vcc':return S.on[c.id]?`${g} no tiene orden de marcha`:`${g} no tiene alimentación`}return`${g} no tiene alimentación`};
const cap=s=>s?s[0].toUpperCase()+s.slice(1)+'.':'',list=p=>[...new Set(p.filter(e=>!e[1]).map(e=>says(e[0],e[2])))].join(' y ');
function why2(c,i,j,u,dc){const v=nv(c,i,j);if(v&&v!=u)return`Le llegan ${v} V y es de ${u} V.`;if(v&&dc&&dcv(c,i,j)!=u)return dcv(c,i,j)?'Tiene la polaridad al revés.':'Le llega alterna y es de continua.';let b=null;const R={},ks=Object.keys(S.P);for(const s of ks)R[s]=dij('S:'+s,c.g);
 for(const s of ks)for(const t of ks)if(vv(s,t)==u&&s!='PE'&&t!='PE'&&(!dc||S.P[s].dc&&S.P[s].pol)){const x=R[s].d[c.id+':'+i],y=R[t].d[c.id+':'+j];if(x!=null&&y!=null&&(!b||x+y<b[0]-1e-9))b=[x+y,[...R[s].path(c.id+':'+i),...R[t].path(c.id+':'+j)]]}
 if(b)return cap(list(b[1]))||'Revisa el cableado.';for(const q of[i,j])if(!ks.some(s=>R[s].d[c.id+':'+q]!=null))return`El borne ${BN(c,q)} no está cableado hasta la alimentación.`;return`No hay ${u} V entre los potenciales a los que está conectado.`}
function why3(c,t){let b=null;for(const s in S.P)if(S.P[s].a>0){const r=dij('S:'+s);if(r.d[c.id+':'+t]!=null&&(!b||r.d[c.id+':'+t]<b[0]))b=[r.d[c.id+':'+t],r.path(c.id+':'+t)]}return b?cap(list(b[1]))||'Le faltan fases o vienen repetidas.':'No está cableado hasta la red.'}
function why(c){const d=D[c.t];if(d.k=='mot'){const m=S.M[c.id];if(m?.w)return m.w;return['t','6','dah','2v','rb'].includes(d.m)?why3(c,0):why2(c,0,1,c.u,d.m[0]=='c')}
 if(d.k=='vf'){if(!S.on[c.id])return c.t=='vf'?why3(c,0):why2(c,0,1,230);return'Tiene alimentación. Falta la orden en DI1 o DI2, y no en las dos a la vez.'}if(d.k=='vcc')return S.on[c.id]?'Tiene alimentación. Falta la orden en DI1.':why2(c,0,1,230);
 if(d.k=='fas'){const t=tri(c,[0,1,2]);return t.on?'Las fases están en orden inverso.':why3(c,0)}if(d.pw=='3')return why3(c,0);if(d.pw=='r')return'No le llega alterna.';if(d.k=='ssr')return why2(c,...d.cx,c.u);if(d.k=='det')return why2(c,0,2,24,1);if(d.k=='plc')return why2(c,...d.pi,24,1);if(d.k=='eq')return why2(c,...d.pw2,24,1);return why2(c,0,1,c.u)}
