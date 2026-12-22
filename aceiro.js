/* Aceiro (SPEC §26.1, Issue #72): faixa de terra limpa entre o incêndio e o abrigo. Quem vê fogo vivo a menos de 260 px do próprio abrigo, estando
     a <420 px dele, pode abrir um aceiro: três células em arco a ~55 px do abrigo, no lado do fogo, são capinadas (veg 0) e marcadas c.aceiro,
     que Fogo.blocked passa a tratar como vala, estrada ou água (o fogo não salta). O valor da tarefa cresce com a proximidade do fogo
     (1 − d/260), com a lavoura nas células do abrigo e com o medo de quem já viu fogo, e cai com o trabalho e a viagem; um aceiro por abrigo
     por vez (vale até a vegetação voltar: some depois de 12 dias de jogo, c.aceiroAte). Sem número por regime. Medidas: Aceiro.summary(s),
     s.tot.aceiroN. cfg.aceiro=0 desliga. Complementa Fogo.spreadMul (valas, estradas e água já barravam o fogo). */
const Aceiro = (() => {
  'use strict';
  const {min,max,hypot,atan2,cos,sin}=Math;
  const FPM=120,DAY=1440*FPM;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const KINDS=new Set(['aceiro']);
  const A=s=>s.aceiros??=new Map();
  function init(s){A(s)}
  const nearestFire=(s,p)=>{let f=null,d=1e9;for(const t of s.fires||[]){const x=hypot(t.x-p.x,t.y-p.y);if(x<d){d=x;f=t}}return f?{f,d}:null};
  function spot(s,cave,fire){
    const g=atan2(fire.y-cave.y,fire.x-cave.x);
    return {x:cave.x+55*cos(g),y:cave.y+55*sin(g),g};
  }
  function options(s,a,ctx){
    if(s.cfg.aceiro===0||!a.adult||a.energy<30||!s.fires?.length||!a.cave)return;
    const nf=nearestFire(s,a.cave);if(!nf||nf.d>260)return;
    if(hypot(a.x-nf.f.x,a.y-nf.f.y)>420)return;
    const ac=A(s).get(a.cave);if(ac&&s.frame<ac)return;
    const site=spot(s,a.cave,nf.f);
    const c=s.world.cellAt(site.x,site.y);if(!c||c.water||c.aceiro)return;
    const v=.6+1.2*(1-nf.d/260)+.4*clamp(a.danger||0)+(c.crop?.4:0)-ctx.work(.5)-ctx.travel(site);
    ctx.consider({kind:'aceiro',site:{x:site.x,y:site.y,kind:'spot',uid:'ac'+a.cave.id,g:site.g},t:.5},v);
  }
  function finish(s,a,t){
    const p=t.site;if(!p||hypot(a.x-p.x,a.y-p.y)>70){a.detail='Estava longe demais do aceiro.';return 0}
    const W=s.world,g=p.g??0;let n=0;
    for(const k of [-1,0,1]){
      const x=p.x-sin(g)*24*k,y=p.y+cos(g)*24*k,c=W.cellAt(x,y);
      if(!c||c.water||c.aceiro)continue;
      c.aceiro=true;c.aceiroAte=s.frame+12*DAY;c.veg=0;n++;
    }
    if(!n){a.detail='O aceiro já estava aberto.';return 0}
    A(s).set(a.cave,s.frame+3*DAY);
    tally(s,'aceiroN');tally(s,'aceiroCelulas',n);
    s.emit('build',a.id,a.name+' abriu um aceiro para barrar o fogo.',1,p.x,p.y);
    a.detail='Abriu um aceiro.';return 1;
  }
  const label=()=>['Abrindo um aceiro contra o fogo','craft'];
  function minute(s){
    if(s.cfg.aceiro===0||s.tick%30)return;
    for(const c of s.world.cells||[])if(c.aceiro&&s.frame>c.aceiroAte){c.aceiro=false;c.aceiroAte=0}
  }
  function summary(s){const t=s.tot||{};return {aceiros:t.aceiroN||0,celulas:t.aceiroCelulas||0,bloqueios:t.fireBlocked||0}}
  return {KINDS,init,options,finish,label,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Aceiro',ordem:100,mod:Aceiro});