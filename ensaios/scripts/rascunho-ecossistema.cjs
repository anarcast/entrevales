// Rascunho da SPEC_MUNDO_VIVO (secao 22.1). Modelo de brinquedo, fora do motor.
// Ecossistema em manchas: planta -> herbivoros -> predador, com e sem matagal (refugio), migracao e estoque de carcaça. 1 passo = 1 min.
function rnd(s){return()=>{s=(s+0x6D2B79F5)|0;let z=Math.imul(s^(s>>>15),s|1);z^=z+Math.imul(z^(z>>>7),z|61);return((z^(z>>>14))>>>0)/4294967296}}
function roda(seed,{refugio,migra,resp,caca,medo,alt,corre,prod=1}){const r=rnd(seed),n=16,N=n*n,V=[],H=[],P=[],K=[],D=[];for(let i=0;i<N;i++){K.push(.4+1.2*r());D.push(refugio?(r()<.35?.6+.3*r():.1*r()):0);V.push(K[i]*.8);H.push(r()<.5?1+r():0);P.push(r()<.12?1:0)}
 const viz=i=>{const x=i%n,y=i/n|0,o=[];if(x)o.push(i-1);if(x<n-1)o.push(i+1);if(y)o.push(i-n);if(y<n-1)o.push(i+n);return o};
 let h0=0,p0=0,mh=1e9;for(let t=0;t<600;t++){const est=1+.45*Math.sin(t/36*6.283);for(let i=0;i<N;i++){
   V[i]+=.16*prod*est*V[i]*(1-V[i]/K[i])+.004;const eat=Math.min(V[i]*.6,H[i]*.075*V[i]/(V[i]+.25));V[i]-=eat;let h=H[i];
   const a=h*(1-D[i]*.85),pr=P[i]*(resp===3?.42*a*a/(1.1+a*a):.42*a/(1.1+a));const ca=caca&&(i%n)<4?Math.min(h,.05*h):0;
   const nasce=eat*2.1,morre=h*.055;const inteiro=x=>{const f=Math.floor(x);return f+(r()<x-f?1:0)};
   H[i]=Math.max(0,h+inteiro(nasce)-inteiro(morre)-inteiro(Math.min(h,pr))-inteiro(ca));P[i]=Math.max(0,P[i]+inteiro(pr*.16+(alt?P[i]*.016*V[i]/K[i]:0))-inteiro(P[i]*.028));}
  if(migra)for(let i=0;i<N;i++){const vs=viz(i);const mv=(A,f,q)=>{let k=0;for(let j=0;j<A[i]&&j<9;j++)if(r()<q)k++;if(!k)return;const b=vs.map(v=>[v,f(v)+.25*r()]).sort((a,b)=>b[1]-a[1])[0];if(b[1]>f(i)){A[i]-=k;A[b[0]]+=k}};mv(H,v=>V[v]-.12*H[v]-(medo?.35*Math.min(2,P[v])*(1-D[v]):0),.3);if(corre)for(let j=0;j<P[i];j++)if(H[i]<.6&&r()<.5){const x=i%n,y=i/n|0;let b=i,bs=-1;for(let g=0;g<6;g++){const X=Math.max(0,Math.min(n-1,x+Math.floor(r()*7)-3)),Y=Math.max(0,Math.min(n-1,y+Math.floor(r()*7)-3)),k=Y*n+X,sc=H[k]-P[k];if(sc>bs){bs=sc;b=k}}if(b!==i){P[i]--;P[b]++;break}}mv(P,v=>.25*H[v]*(1-D[v]*.5)-.2*P[v],.3)}
  const sh=H.reduce((a,b)=>a+b),sp=P.reduce((a,b)=>a+b);if(t>60)mh=Math.min(mh,sh);if(t>=300){h0+=sh/300;p0+=sp/300}}
 return{H:H.reduce((a,b)=>a+b),P:P.reduce((a,b)=>a+b),h0,p0,V:V.reduce((a,b)=>a+b)/K.reduce((a,b)=>a+b)}}
const M={resp:2,migra:1};
const casos={'ninguem muda de lugar':{resp:2},'muda para a mancha vizinha':M,'+ refugio':{...M,refugio:1},'+ predador procura longe':{...M,corre:1},'+ bicho miudo':{...M,alt:1},'+ miudo + refugio':{...M,alt:1,refugio:1},'+ miudo + refugio + medo':{...M,alt:1,refugio:1,medo:1},'+ miudo + longe':{...M,alt:1,corre:1},'+ miudo + longe + refugio + medo':{...M,alt:1,corre:1,refugio:1,medo:1},'miudo, com gente cacando':{...M,alt:1,caca:1}};
const out=[];for(const[k,c]of Object.entries(casos)){let p=0,h=0,v=0;const n=40;for(let s=1;s<=n;s++){const R=roda(s*77,c);if(R.H>0)h++;if(R.P>0)p++;v+=R.V/n}out.push({caso:k,'presa viva %':100*h/n,'predador vivo %':100*p/n,'planta %':Math.round(100*v)})}console.table(out);
