/* bigman.js — Big-Man e sombra da dívida social (SPEC §20.2, Issue #101).
   Quem recebe da partilha do fundo fica devendo deferência a quem deu (polity.js, redistribute: addDefer(b,a,'partilha')).
   Essa deferência já pesa no voto: g.gov decide quem fala pelo grupo e quem manda em cada domínio.
   Aqui ela também vira serviço. Quem deve pode pagar vigiando os bens de quem deu: o abrigo dele, ou a roça com plantio ou bicho.
   Vale pela dívida (até 1,5) medida no ganho típico do próprio devedor (a.vAvg, o valor médio da melhor opção dele), pelo risco que o bem corre (gente por perto, ameaça) e pelo próprio laço com o credor, menos o trabalho
   e o caminho. É uma opção como as outras, nada obriga.
   Cada minuto de vigia paga até .3 da dívida de partilha, e o bem ganha guarda (o.guards, que
   claims.js e life.js já contam contra furto e ataque).
   cfg.bigman=0 desliga. Contadores: s.tot.bigmanGuarda (turnos), bigmanPago (dívida quitada em serviço). */
const BigMan = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  // Maior credor de partilha de a, do mesmo grupo e vivo.
  function creditor(s,a){
    const m=a.defer?.partilha;if(!m||!m.size)return null;
    let best=null,bw=.3;
    for(const [j,w] of m){if(w<=bw)continue;const b=s.all[j];if(!b||b.dead||b.group!==a.group||b===a)continue;best=b;bw=w}
    return best?{b:best,w:bw}:null;
  }
  function risk(s,o,owner){
    let r=0;
    for(const x of s.agents)if(x!==owner&&!x.dead&&x.group!==owner.group&&hypot(x.x-o.x,x.y-o.y)<130)r+=.5;
    if(o.kind==='cave')r+=owner.threat||0;
    if(o.kind==='plot')r*=(o.crop?.6:0)+(s.world.animals.filter(n=>n.pen===o&&!n.dead).length?.4:0);
    return r+(o.breached||0);
  }
  function options(s,a,ctx){
    if(s.cfg.bigman===0||!a.adult||a.group<0)return;
    const c=creditor(s,a);if(!c)return;
    const B=c.b,sites=[B.cave];
    for(const uid of B.claims||[]){const o=s.objects.get(uid);if(o&&!o.dead&&o.kind==='plot'&&(o.claims?.get(B.id)||0)>=.6)sites.push(o)}
    for(const o of sites){
      if(!o||hypot(o.x-a.x,o.y-a.y)>360)continue;
      if(o.guards?.size)continue;
      const r=risk(s,o,B);if(r<.3)continue;
      const tie=a.ties?.get(B.id)||0;
      const v=(.6*min(1.5,c.w)*max(1,a.vAvg||1)+.35*min(2,r)+.15*clamp(tie))*(1+ctx.V.f*.1)-ctx.work(.5)-ctx.travel(o);
      if(v>0)ctx.consider({kind:'guard',site:o,h:.5,t:.5,claim:false,bigman:B.id},v);
    }
  }
  // Quem está vigiando pelo credor paga a dívida aos poucos (a cada minuto, pelos que estão no turno).
  function minute(s){
    if(s.cfg.bigman===0)return;
    for(const a of s.agents){
      const t=a.task;if(a.dead||!t||t.kind!=='guard'||t.bigman==null||t.phase!=='work')continue;
      const m=a.defer?.partilha,w=m?.get(t.bigman)||0;if(w<=0)continue;
      const x=min(w,.3);m.set(t.bigman,w-x);tally(s,'bigmanPago',x);
      if(!t.bmCounted){t.bmCounted=true;tally(s,'bigmanGuarda')}
    }
  }
  return {options,minute,creditor,risk};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'BigMan',ordem:100,mod:BigMan});
