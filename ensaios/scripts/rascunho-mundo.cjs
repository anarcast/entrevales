// Rascunho do gerador novo: altura -> água -> clima -> solo -> bioma. Só para medir; não é código do motor.
const zlib=require('zlib'),fs=require('fs');
const {floor,min,max,abs,hypot,exp,sqrt,sin,cos,pow,atan2,PI}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v));
function rnd(seed){let h=1779033703;for(const ch of String(seed))h=Math.imul(h^ch.charCodeAt(0),3432918353);return()=>{h=(h+0x6D2B79F5)|0;let z=h;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);return((z^(z>>>14))>>>0)/4294967296}}
function noise(r){const g=new Float32Array(4096);for(let i=0;i<4096;i++)g[i]=r()*2-1;const s=t=>t*t*t*(t*(t*6-15)+10),at=(a,b)=>g[((a&63)*64+(b&63))];return(x,y)=>{const a=floor(x),b=floor(y),u=s(x-a),v=s(y-b);return(at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v}}
const fbm=(n,x,y,o=5)=>{let v=0,a=.5,t=0;for(let k=0;k<o;k++){v+=a*n(x,y);t+=a;x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return v/t};
const ridge=(n,x,y,o=4)=>{let v=0,a=.5,t=0;for(let k=0;k<o;k++){v+=a*(1-abs(n(x,y))*2);t+=a;x=x*2.1+5.3;y=y*2.1+31;a*=.5}return v/t};
const FORMAS=['continente','dois','arquipelago','costa','peninsula','interior','mar-interno','ilha-grande'];
const CLIMAS=['temperado','tropical','frio','arido','gradiente'];
function make(seed,o={}){
  const CS=o.cs||16,W=floor(3840/CS),H=floor(2520/CS),N=W*H,T={},t0=performance.now();let tt=t0;const mark=k=>{const n=performance.now();T[k]=+(n-tt).toFixed(1);tt=n};
  const R=rnd(seed+'plano'),forma=o.forma||FORMAS[floor(R()*FORMAS.length)],clima=o.clima||CLIMAS[floor(R()*CLIMAS.length)];
  const relevo=.15+.85*R(),vento=R()*2*PI,chuva=.7+.6*R(),ang=R()*PI,frioAng=R()*2*PI;
  const n1=noise(rnd(seed+'a')),n2=noise(rnd(seed+'b')),n3=noise(rnd(seed+'c')),n4=noise(rnd(seed+'d')),A=W/H;
  const e=new Float32Array(N),idx=(x,y)=>y*W+x;
  // 1. massa de terra + relevo
  const c=[];if(forma==='dois'){const f=.28+.06*R();c.push([-f*A*cos(ang)*1.05,-f*sin(ang)*1.1,.40],[f*A*cos(ang)*1.05,f*sin(ang)*1.1,.38])}else if(forma==='arquipelago'){const k=6+floor(R()*6);for(let i=0;i<k;i++)c.push([(R()-.5)*1.5*A*.55,(R()-.5)*.86,.10+.15*R()])}else if(forma==='ilha-grande')c.push([0,0,.40]);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=(x/W-.5)*A,v=y/H-.5,wx=u+.09*n3(u*4+3,v*4),wy=v+.09*n3(u*4,v*4+8);
    const edge=min(x/W,1-x/W,(y/H)*1/A*1.4,(1-y/H)/A*1.4);let m;
    if(forma==='interior')m=.62;
    else if(forma==='costa'){const d=wx*cos(ang)/A*1.6+wy*sin(ang)*1.6;m=.42+d}
    else if(forma==='mar-interno'){m=min(.55,(hypot(wx/A*1.35,wy*1.2)-.25)*2.6-.02)}
    else if(forma==='continente')m=min(.55,edge*4.0-.22);
    else if(forma==='peninsula'){const d=wx*cos(ang)/A+wy*sin(ang),q=abs(-wx*sin(ang)/A+wy*cos(ang));m=.62-max(0,d+.05)*.25-(d>-.12?max(0,q-.17)*3.1*cl((d+.12)*5):0)}
    else{m=-.3;for(const[a,b,r]of c)m=max(m,(r-hypot(wx-a,wy-b))*2.3+.06)}
    let base=m+.42*fbm(n1,u*3.2,v*3.2,5);if(forma==='dois'){const d=abs(wx*cos(ang)/A*1.3+wy*sin(ang)*1.3+.10*n2(u*3,v*3));base=min(base,(d-.055)*4.2)}if(forma==='ilha-grande'||forma==='arquipelago'||forma==='continente'||forma==='dois')base=min(base,(edge-.075-.075*fbm(n2,u*5+40,v*5,4))*6);
    const faixa=cl(.5+1.3*fbm(n2,u*1.6+9,v*1.6,3));
    const cume=pow(cl(ridge(n4,u*2.6,v*2.6,4)),2.2)*faixa*relevo;
    e[idx(x,y)]=base<=0?base*.6:base*.30+cume*1.9*cl(base*3)+.035*(1+fbm(n3,u*9,v*9,4))+.02*relevo*n3(u*22,v*22);
  }
  mark('altura');
  // 2. preencher buracos rasos e achar por onde a água sai (Priority-Flood com direção)
  const jr=rnd(seed+'jit'),jn=new Float32Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++)jn[idx(x,y)]=.022*(1+n4(x/5,y/5))+.004*jr();const jit=jn;const flow=(kf)=>{
    const f=Float32Array.from(e),to=new Int32Array(N).fill(-1),done=new Uint8Array(N),ord=new Int32Array(N);let no=0;
    const hk=new Float32Array(N+1),hv=new Int32Array(N+1);let hn=0;
    const push=(k,v)=>{let i=hn++;while(i>0){const j=(i-1)>>1;if(hk[j]<=k)break;hk[i]=hk[j];hv[i]=hv[j];i=j}hk[i]=k;hv[i]=v};
    const pop=()=>{const r=hv[0],k=hk[--hn],v=hv[hn];let i=0;for(;;){let l=2*i+1;if(l>=hn)break;if(l+1<hn&&hk[l+1]<hk[l])l++;if(hk[l]>=k)break;hk[i]=hk[l];hv[i]=hv[l];i=l}hk[i]=k;hv[i]=v;return r};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=idx(x,y);if(e[i]<=0||x===0||y===0||x===W-1||y===H-1){done[i]=1;push(f[i],i)}}
    while(hn){const i=pop(),x=i%W,y=(i/W)|0;ord[no++]=i;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const k=idx(X,Y);if(done[k])continue;done[k]=1;to[k]=i;if(f[k]<=f[i])f[k]=f[i]+1e-5;push(f[k]+jit[k],k)}}
    return {f,to,ord};
  };
  let F=flow();
  // 3. erosão leve: a água cava o vale (stream power), 4 passadas
  for(let p=0;p<(o.eros??4);p++){const ar=new Float32Array(N).fill(1);for(let j=N-1;j>=0;j--){const i=F.ord[j];if(F.to[i]>=0)ar[F.to[i]]+=ar[i]}
    for(let j=0;j<N;j++){const i=F.ord[j],t=F.to[i];if(t<0||e[i]<=0)continue;const s=max(0,F.f[i]-F.f[t]),d=.55*sqrt(ar[i]/60)*s;e[i]=max(e[i]-min(d,.7*s),.002)}F=flow()}
  mark('agua+erosao');
  // 4. temperatura e chuva com vento e sombra de chuva
  const temp=new Float32Array(N),wet=new Float32Array(N),baseT={temperado:.5,tropical:.78,frio:.24,arido:.72,gradiente:.5}[clima],amp=clima==='gradiente'?.95:.34;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=idx(x,y),u=x/W-.5,v=y/H-.5;temp[i]=cl(baseT+amp*(clima==='gradiente'?v:(u*cos(frioAng)+v*sin(frioAng)))+.13*fbm(n2,u*4,v*4+30,3)-.62*max(0,e[i]-.28))}
  const vx=cos(vento),vy=sin(vento),ordw=[...Array(N).keys()].sort((a,b)=>(a%W)*vx+((a/W)|0)*vy-(b%W)*vx-((b/W)|0)*vy),hum=new Float32Array(N);
  const seca=clima==='arido'?.42:1;
  for(const i of ordw){const x=i%W,y=(i/W)|0,px=x-vx*1.5,py=y-vy*1.5,X=Math.round(px),Y=Math.round(py),fora=X<0||Y<0||X>=W||Y>=H,k=fora?-1:idx(X,Y);let h=fora?.62:hum[k];
    if(e[i]<=0)h+=(1-h)*.06;else{const up=max(0,e[i]-(k<0?e[i]:e[k]));const ch=min(h,h*(.010+3.2*up));h-=ch*.75;wet[i]=ch}hum[i]=h}
  // suaviza a chuva
  const bl=new Float32Array(N);for(let p=0;p<3;p++){for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0,n=0;for(let d=-3;d<=3;d++){const X=x+d;if(X>=0&&X<W){v+=wet[idx(X,y)];n++}const Y=y+d;if(Y>=0&&Y<H){v+=wet[idx(x,Y)];n++}}bl[idx(x,y)]=v/n}wet.set(bl)}
  const q=[...wet].filter((v,i)=>e[i]>0).sort((a,b)=>a-b),q9=q[floor(q.length*.92)]||1;
  const rain=new Float32Array(N);for(let i=0;i<N;i++){const x=i%W,y=(i/W)|0;rain[i]=e[i]<=0?1:cl((.12+.62*pow(wet[i]/q9,.6)+.30*(hum[i]-.45)+.22*fbm(n3,x/W*5,y/H*5+50,3))*chuva*seca)}
  mark('clima');
  // 5. rios: vazão = chuva somada morro abaixo; lagos = buracos que enchem; alguns nunca chegam ao mar
  const vaz=new Float32Array(N);for(let i=0;i<N;i++)vaz[i]=e[i]>0?max(0,rain[i]-.18*temp[i]):0;
  for(let j=N-1;j>=0;j--){const i=F.ord[j];if(F.to[i]>=0)vaz[F.to[i]]+=vaz[i]*.998}
  const RIO=o.rio??75,lago=new Uint8Array(N),rio=new Uint8Array(N);
  for(let i=0;i<N;i++){if(e[i]<=0)continue;if(F.f[i]-e[i]>.012&&vaz[i]>RIO*.12)lago[i]=1;else if(vaz[i]>RIO)rio[i]=1}
  const dist=(src,mx)=>{const d=new Float32Array(N).fill(mx),qv=[];for(let i=0;i<N;i++)if(src(i)){d[i]=0;qv.push(i)}for(let h=0;h<qv.length;h++){const i=qv[h],x=i%W,y=(i/W)|0;if(d[i]+1>=mx)continue;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=W||Y>=H)continue;const k=idx(X,Y);if(d[k]>d[i]+1){d[k]=d[i]+1;qv.push(k)}}}return d};
  const dDoce=dist(i=>rio[i]||lago[i],24),dMar=dist(i=>e[i]<=0,24);
  mark('rios');
  // 6. bioma: declive, água por perto, temperatura e chuva
  const bio=new Array(N).fill('mar'),slope=new Float32Array(N);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=idx(x,y);if(e[i]<=0)continue;const a=e[idx(min(W-1,x+1),y)],b=e[idx(max(0,x-1),y)],c2=e[idx(x,min(H-1,y+1))],d=e[idx(x,max(0,y-1))];slope[i]=hypot(max(a,0)-max(b,0),max(c2,0)-max(d,0))/2;
    if(lago[i]){bio[i]='lago';continue}if(rio[i]){bio[i]='rio';continue}
    const t=temp[i],r=cl(rain[i]+.2*max(0,1-dDoce[i]/7)),s=slope[i],E=e[i],praiaL=1.4+2.2*(.5+.5*fbm(n4,x/W*9,y/H*9,2));
    if(dMar[i]<=praiaL&&s<.03&&E<.12){bio[i]='praia';continue}
    if(dMar[i]<=5&&E<.07&&t>.62&&r>.55&&dDoce[i]<6){bio[i]='mangue';continue}
    if(E>.60||(E>.48&&t<.25)){bio[i]=t<.22?'neve':'cume';continue}
    if(s<.012&&dDoce[i]<4&&r>.62&&E<.3){bio[i]=t<.3?'turfeira':'pantano';continue}
    if(dDoce[i]<3&&s<.03){bio[i]='varzea';continue}
    if(t<.16){bio[i]=r>.3?'neve':'tundra';continue}
    if(t<.27){bio[i]=r>.34?'taiga':'tundra';continue}
    if(t<.62){bio[i]=E>.42?'campo-de-altitude':r>.66?'mata-umida':r>.48?'floresta':r>.36?'bosque':r>.2?'campo':'estepe';continue}
    bio[i]=r>.68?'selva':r>.52?'mata-seca':r>.36?'savana':r>.19?'caatinga':'deserto';
  }
  mark('biomas');
  return {seed,forma,clima,relevo,W,H,N,CS,e,temp,rain,vaz,rio,lago,bio,slope,dMar,dDoce,T,ms:performance.now()-t0};
}
const COR={mar:[42,120,176],lago:[58,170,190],rio:[60,160,205],praia:[238,217,160],mangue:[70,120,95],cume:[150,140,128],neve:[240,245,248],turfeira:[120,130,100],pantano:[95,140,105],varzea:[134,194,122],tundra:[178,184,160],taiga:[110,150,120],'campo-de-altitude':[170,190,120],'mata-umida':[80,140,85],floresta:[110,168,78],bosque:[150,190,95],campo:[184,208,108],estepe:[205,196,130],selva:[62,125,52],'mata-seca':[140,150,75],savana:[207,196,108],caatinga:[196,170,125],deserto:[230,207,143]};
function crc(b){let c,t=crc.t||(crc.t=Array.from({length:256},(_,n)=>{c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0}));c=~0;for(const x of b)c=t[(c^x)&255]^(c>>>8);return ~c>>>0}
function png(w,h,rgb,file){const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)rgb.copy(raw,y*(w*3+1)+1,y*w*3,(y+1)*w*3);const ch=(t,d)=>{const l=Buffer.alloc(4),c=Buffer.alloc(4),q=Buffer.concat([Buffer.from(t),d]);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(q));return Buffer.concat([l,q,c])};const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]))}
module.exports={make,COR,png,FORMAS,CLIMAS};
