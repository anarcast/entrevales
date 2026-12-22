/* Colisão física de cercas e muros de terra (SPEC §13.1, Issue #136). Um passo de caminhada que atravessa um trecho erguido (altura >=1) da cerca
     de uma terra (lands.js: l.fence.h, elipse de raio r e .8·r, trechos numerados a partir do ângulo da abertura) é barrado: a pessoa fica onde estava, o
     avanço do caminho é devolvido e ela desliza 3 px ao longo da cerca no sentido da abertura (a abertura, os trechos sem obra e as terras
     sem cerca não barram). Anti-travamento: depois de 60 passos barrados seguidos (<30 passos de folga entre eles), a pessoa pula o trecho:
     gasta 3 de energia, conta como invasão da terra (l.breaches, l.intr) e s.tot.wallPulo; muro de pedra (altura >=2) exige 120 passos.
     Sem regime prévio: quem fica barrado é quem o mundo barra. Mede s.tot.wallBloq (passos barrados), wallPulo e Colisao.summary(s).
     cfg.wallBlock=0 desliga. Muros de fundo (funds, works 'muro') seguem abstratos (f.wall). */
const Colisao = (() => {
  'use strict';
  const {min,max,hypot,cos,sin,PI}=Math;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const ccw=(a,b,c)=>(c.y-a.y)*(b.x-a.x)>(b.y-a.y)*(c.x-a.x);
  const cross=(a,b,c,d)=>ccw(a,c,d)!==ccw(b,c,d)&&ccw(a,b,c)!==ccw(a,b,d);
  const ptAt=(l,t)=>({x:l.x+l.r*cos(t),y:l.y+l.r*.8*sin(t)});
  const gaps=l=>l.fence.h.length>=12?[0,1]:[0];
  function wallBlock(s,a,p){
    if(s.cfg.wallBlock===0||!s.lands)return null;
    const A={x:a.x,y:a.y};
    for(const l of s.lands){
      if(l.dead||!l.fence||!l.fence.h)continue;
      if(hypot(l.x-A.x,l.y-A.y)>l.r*1.3+30)continue;
      const N=l.fence.h.length,g=gaps(l);
      for(let i=0;i<N;i++){
        const h=l.fence.h[i];
        if(h<1||g.includes(i))continue;
        const t0=l.fence.ang+i/N*2*PI,t1=l.fence.ang+(i+1)/N*2*PI,P=ptAt(l,t0),Q=ptAt(l,t1);
        if(!cross(A,p,P,Q))continue;
        // Barrado: conta passos seguidos e, preso demais, pula.
        const seq=(s.frame-(a.wallLast??-1e9))<30?(a.wallSeq||0)+1:1;
        a.wallLast=s.frame;a.wallSeq=seq;
        if(seq>(h>=2?120:60)){
          a.wallSeq=0;a.energy=max(0,a.energy-3);
          l.breaches=(l.breaches||0)+1;l.intr=(l.intr||0)+1;tally(s,'wallPulo');
          return null;
        }
        tally(s,'wallBloq');
        // Desliza pela cerca rumo à abertura mais próxima.
        const gm=g.map(k=>ptAt(l,l.fence.ang+(k+.5)/N*2*PI)).reduce((b,q)=>hypot(q.x-A.x,q.y-A.y)<hypot(b.x-A.x,b.y-A.y)?q:b);
        let ux=Q.x-P.x,uy=Q.y-P.y;const L=hypot(ux,uy)||1;ux/=L;uy/=L;
        if(ux*(gm.x-A.x)+uy*(gm.y-A.y)<0){ux=-ux;uy=-uy}
        return {x:A.x+3*ux,y:A.y+3*uy,dir:ux<0?-1:1};
      }
    }
    return null;
  }
  function init(s){s.wallBlock=(a,p)=>wallBlock(s,a,p)}
  function summary(s){const t=s.tot||{};return {barrados:t.wallBloq||0,pulos:t.wallPulo||0}}
  return {init,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Colisao',ordem:100,mod:Colisao});