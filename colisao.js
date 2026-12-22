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
  // Muro de fundo (works 'muro', f.wall de 1 a 3): um anel de raio FR em volta do fundo construído, fechado exceto por um portão de ±.3 rad voltado para o
  // abrigo ou a terra mais próximos (f.gateAng, fixado na primeira vez). Quem atravessa o anel fora do portão é barrado do mesmo modo que na cerca de terra
  // (desliza rumo ao portão, e preso por 60 passos, 120 se o muro é de nível >=2, pula com 3 de energia, s.tot.wallPuloFundo). Sem regime prévio: o portão
  // abre para quem o mundo põe do lado de lá. cfg.wallBlock=0 desliga.
  const FR=60;
  const gateOf=(s,f)=>{
    if(f.gateAng!=null)return f.gateAng;
    let b=null,bd=1e9;for(const c of [...(s.world.caves||[]),...(s.lands||[])]){const d=hypot(c.x-f.x,c.y-f.y);if(d>20&&d<bd){bd=d;b=c}}
    return f.gateAng=b?Math.atan2(b.y-f.y,b.x-f.x):0;
  };
  function fundBlock(s,a,p){
    for(const f of s.world.funds||[]){
      if(!f.built||!(f.wall>=1))continue;
      const d0=hypot(a.x-f.x,a.y-f.y),d1=hypot(p.x-f.x,p.y-f.y);
      if(d0>FR+40&&d1>FR+40)continue;
      if((d0<FR)===(d1<FR))continue;
      const g=gateOf(s,f),th=Math.atan2(p.y-f.y,p.x-f.x);
      let dth=Math.abs(th-g);dth=min(dth,2*PI-dth);
      if(dth<.3)continue;
      const seq=(s.frame-(a.wallLast??-1e9))<30?(a.wallSeq||0)+1:1;
      a.wallLast=s.frame;a.wallSeq=seq;
      if(seq>(f.wall>=2?120:60)){a.wallSeq=0;a.energy=max(0,a.energy-3);tally(s,'wallPuloFundo');return null}
      tally(s,'wallBloqFundo');
      // Desliza ao longo do anel rumo ao portão.
      const ta=Math.atan2(a.y-f.y,a.x-f.x);let diff=g-ta;while(diff>PI)diff-=2*PI;while(diff<-PI)diff+=2*PI;
      const sg=diff>=0?1:-1,ux=-sin(ta)*sg,uy=cos(ta)*sg;
      return {x:a.x+3*ux,y:a.y+3*uy,dir:ux<0?-1:1};
    }
    return null;
  }
  function init(s){s.wallBlock=(a,p)=>wallBlock(s,a,p)||(s.cfg.wallBlock===0?null:fundBlock(s,a,p))}
  function summary(s){const t=s.tot||{};return {barrados:t.wallBloq||0,pulos:t.wallPulo||0,barradosFundo:t.wallBloqFundo||0,pulosFundo:t.wallPuloFundo||0}}
  return {init,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Colisao',ordem:100,mod:Colisao});