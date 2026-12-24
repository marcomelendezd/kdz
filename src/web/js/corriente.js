/* KDZ · intensidades: resuelve el circuito con cada hilo, contacto y carga como una resistencia
   Las fases son fasores (parte real e imaginaria). La eliminación por estrella-malla solo suma
   términos positivos, así que no pierde precisión entre hilos (1 mΩ) y cargas (kΩ). */
const FAS=[[0,0],[1,0],[-.5,-Math.sqrt(3)/2],[-.5,Math.sqrt(3)/2]],GH=1000,GC=200,VF=230.6;
function resuelve(n,E,J){/* E: [i,j,g], nodo -1 = tierra; J: [i,re,im] */
 const A=Array.from({length:n},()=>new Map),t=new Float64Array(n).fill(1e-12),R=new Float64Array(n),Q=new Float64Array(n),Vr=new Float64Array(n),Vi=new Float64Array(n);
 const s=(i,j,g)=>{if(i==j||!g)return;if(i<0)t[j]+=g;else if(j<0)t[i]+=g;else{A[i].set(j,(A[i].get(j)||0)+g);A[j].set(i,(A[j].get(i)||0)+g)}};for(const[i,j,g]of E)s(i,j,g);for(const[i,a,b]of J)if(i>=0){R[i]+=a;Q[i]+=b}
 const B=[],hecho=new Uint8Array(n),ord=[],mete=i=>{(B[A[i].size]??=[]).push(i)};for(let i=0;i<n;i++)mete(i);
 for(let k=0,d=0;k<n;){while(!B[d]?.length)d++;const x=B[d].pop();if(hecho[x])continue;if(A[x].size!=d){mete(x);d=Math.min(d,A[x].size);continue}hecho[x]=1;k++;const l=[...A[x]];let G=t[x];for(const[,g]of l)G+=g;ord.push([x,l,G]);
  for(let a=0;a<l.length;a++){const[i,gi]=l[a],f=gi/G;A[i].delete(x);t[i]+=f*t[x];R[i]+=f*R[x];Q[i]+=f*Q[x];for(let b=a+1;b<l.length;b++)s(i,l[b][0],f*l[b][1])}for(const[i]of l){mete(i);if(A[i].size<d)d=A[i].size}}
 for(let k=n;k--;){const[x,l,G]=ord[k];let a=R[x],b=Q[x];for(const[i,g]of l){a+=g*Vr[i];b+=g*Vi[i]}Vr[x]=a/G;Vi[x]=b/G}return[Vr,Vi]}
/* consumo de cada aparato en W cuando no se ha puesto a mano */
const vatios=c=>{const d=D[c.t];if(c.wa!=null)return c.wa;return d.r?(c.u==24?4:8):{ev:10,frn:30,sir:5,emi:2,tim:3}[c.t]||(d.co?10:3)};
const iNom=c=>{const m=D[c.t].m,P=c.kw*1000;return m=='cc'||m=='cs'?P/.8/c.u:m=='1'||m=='1a'?P/.65/c.u:P/(Math.sqrt(3)*400*.64)};
/* cargas de un aparato: [borne o nodo, borne o nodo, conductancia] */
function cargas(c){const d=D[c.t],id=c.id,T=i=>id+':'+i,X='X:'+id,o=[],y3=(l,g)=>l.forEach(i=>o.push([T(i),X+l[0],g])),av=S.av;if(av&&av.c==id&&av.k=='bobina')return o;
 switch(d.k){case'load':{const P=vatios(c);if(P)o.push([T(0),T(1),P/c.u**2]);break}
 case'fas':if(c.wa)y3([0,1,2],c.wa/(3*VF*VF));break;
 case'mot':{const m=S.M[id],k=(S.cg[id]??100)/100*(m?.on?1:5),I=iNom(c)*k;
  if(d.m=='6'){const g=I/Math.sqrt(3)/400;o.push([T(0),T(5),g],[T(1),T(6),g],[T(2),T(4),g])}else if(d.m=='dah'||d.m=='2v'){y3([0,1,2],I/VF);y3([4,5,6],I/VF)}else if(d.m=='t'||d.m=='rb')y3([0,1,2],I/VF);
  else if(d.m=='1a')o.push([T(0),T(1),.8*I/c.u],[T(3),T(4),.2*I/c.u]);else{o.push([T(0),T(1),I/c.u]);if(d.m=='cs')o.push([T(2),T(3),.1*I/c.u])}break}
 case'pow':case'vf':case'vcc':{const P=(S.on[id]?S.Pg[id]||0:0)/.9+3;if(d.pw=='3'||c.t=='vf')y3([0,1,2],P/(3*VF*VF));else o.push([T(0),T(1),P/(c.u&&d.k=='pow'?c.u:230)**2]);break}
 case'ssr':o.push([T(d.cx[0]),T(d.cx[1]),2/c.u**2]);break;case'det':o.push([T(0),T(2),.01/24]);break;case'plc':o.push([T(d.pi[0]),T(d.pi[1]),7/576]);break;
 case'eq':if(d.pw2[0]>=0&&d.pw2[1]>=0)o.push([T(d.pw2[0]),T(d.pw2[1]),5/576])}
 if(av?.k=='fuga'&&av.c==id)o.push([T(0),'S:PE',1/900]);return o}
/* calcula S.I (cargas), S.IW (hilos) y S.IP (polos); sonda: dos bornes entre los que se mide */
function corriente(sonda){const ix=new Map,N=k=>{let i=ix.get(k);if(i==null)ix.set(k,i=ix.size);return i};let r=null;S.Pg??={};S.cg??={};const pw=doc.c.filter(c=>['pow','vf','vcc'].includes(D[c.t].k));
 for(let it=0;it<(pw.length?3:1);it++){const E=[],J=[],W=[],K=[],F=[];ix.clear();const arco=(a,b,g)=>E.push([N(a),N(b),g]);
  for(const u of['L1','L2','L3','N','PE'])E.push([N('S:'+u),-1,100]);for(const i of[1,2,3])J.push([N('S:L'+i),100*VF*FAS[i][0],100*VF*FAS[i][1]]);
  arco('S:P','S:M',100);J.push([N('S:P'),2400,0],[N('S:M'),-2400,0]);
  for(const[a,b,c,,p,w]of edges(0)){const g=c&&p?(D[c.t].k=='res'?.5:GC):GH;if(w)W.push([w.id,E.length]);else if(c&&p)K.push([c.id,E.length,p]);arco(a,b,g)}
  for(const c of pw){if(!S.on[c.id])continue;const s={};for(const[t,q,o]of outs(c)){if(o.off)continue;if(o.at!=null)o.a=S.at?.[c.id]?.[o.at]||o.at+1;const k='S:'+c.id+q;if(o.pol!=null)(s[o.s]??={})[o.pol]=[k,o.V];else{const z=D[c.t].pw=='3'?-1:N('Y:'+c.id),V=o.V/Math.sqrt(3)*100;E.push([N(k),z,100]);J.push([N(k),V*FAS[o.a][0],V*FAS[o.a][1]]);if(z>=0)J.push([z,-V*FAS[o.a][0],-V*FAS[o.a][1]])}F.push([c.id,c.id+':'+t,k])}
   for(const q of Object.values(s))if(q[0]&&q[1]){arco(q[1][0],q[0][0],100);J.push([N(q[1][0]),100*q[1][1],0],[N(q[0][0]),-100*q[1][1],0])}}
  const L=[];for(const c of doc.c)for(const[a,b,g]of cargas(c)){L.push([c.id,E.length]);arco(a,b,g)}
  if(sonda)arco(sonda[0],sonda[1],1e-7);const[Vr,Vi]=resuelve(ix.size,E,J),I=e=>{const[i,j,g]=E[e];return[((i<0?0:Vr[i])-(j<0?0:Vr[j]))*g,((i<0?0:Vi[i])-(j<0?0:Vi[j]))*g]};
  if(sonda){const a=N(sonda[0]),b=N(sonda[1]);r=Math.hypot(Vr[a]-Vr[b],Vi[a]-Vi[b]);if(it<(pw.length?2:0))continue;return r}
  /* potencia que entrega cada fuente, para cargarla a su entrada */
  const Pg={};for(const[id,a,k]of F){const i=N(a),j=N(k),x=(Vr[j]-Vr[i])*GH,y=(Vi[j]-Vi[i])*GH;Pg[id]=(Pg[id]||0)+Math.max(0,x*Vr[j]+y*Vi[j])}S.Pg=Pg;
  S.I={};S.IW={};S.IP={};for(const[id,e]of W)S.IW[id]=Math.hypot(...I(e));for(const[id,e,p]of K)(S.IP[id]??=[]).push(I(e));for(const[id,e]of L)S.I[id]=Math.max(S.I[id]||0,Math.hypot(...I(e)))}
 for(const c of doc.c)if(c.t=='m6'&&S.M[c.id]?.x?.includes('triángulo'))S.I[c.id]*=Math.sqrt(3);return r}
const mide=(a,b)=>{const v=corriente([a.join(':'),b.join(':')]),x=[24,230,400].find(u=>Math.abs(v-u)<=u*.012);return x||(v<1?0:Math.round(v))};
const amp=i=>!i||i<.0005?'0 A':i<1?Math.round(i*1000)+' mA':i.toLocaleString('es-ES',{maximumFractionDigits:i<10?1:0})+' A';
const iMax=c=>Math.max(0,...(S.IP?.[c.id]||[]).map(i=>Math.hypot(...i)));
/* disparo térmico, magnético y diferencial. El tiempo va acelerado: al doble del calibre salta en unos 10 s */
function calor(now){const dt=Math.min(.5,(now-(S.t0??now))/1000);S.t0=now;let ch=0;for(const c of doc.c){const d=D[c.t];if(d.k=='dif'){const l=S.man[c.g]&&c.ma?S.IP?.[c.id]:null;if(l){const f=Math.hypot(l.reduce((s,i)=>s+i[0],0),l.reduce((s,i)=>s+i[1],0));if(f*1000>=c.ma){S.man[c.g]=false;S.qt[c.g]=`fuga de ${amp(f)}: la corriente que sale no vuelve por el diferencial`;ch=1}}continue}
  if(!c.ia||d.k!='q'&&d.k!='th')continue;if(d.k=='q'?!S.man[c.g]:S.trip[c.g]){S.ht[c.id]=0;continue}const i=iMax(c),r=i/c.ia,h=S.ht[c.id]||0;S.ht[c.id]=r>1.05&&c.t!='dm3'?h+dt*(r*r-1)/30:Math.max(0,h-dt/20);
  const m=r>=10&&d.k=='q';if(m||S.ht[c.id]>=1){S.ht[c.id]=0;ch=1;if(d.k=='q'){S.man[c.g]=false;S.qt[c.g]=`sobrecarga de ${amp(i)} con un calibre de ${amp(c.ia)}`}else{S.trip[c.g]=true;S.tt[c.g]=`${amp(i)} con el térmico a ${amp(c.ia)}`}}}return ch}
