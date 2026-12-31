/* Postos: funções que exigem ficar parado num ponto durante um turno (SPEC §15.3, dutyPost).
     Posto de portão: o fundo comum cercado por muro (f.wall>0) tem um portão. Um morador que depende do fundo pode assumir o turno e ficar lá
     SHIFT minutos; durante o turno (f.guardUntil), saquear aquele fundo custa mais (Postos.gate(s,site), usada em polity.js:raidPenalty) e o guarda
     é quem sente, em suas decisões, o valor de vigiar o que está guardado. Posto de balcão: quem fica na casa de comércio durante o turno
     (w.dutyUntil) recebe mais depósitos de consignação (urbano.js). Posto de escriba/sacerdote (tabuletas, templo) usa as chaves existentes
     (h.keeper, t.officiant) e não é duplicado aqui.
     Ninguém é obrigado nem pago de antemão: o turno só é assumido se o valor da tarefa vence o custo de ficar parado e de ir até lá, e só
     quando o posto está vago (sem turno em curso). Valor do portão = o que há no fundo (comida) pesado pela dependência de quem decide (mora nele
     ou usa) e pelo risco percebido (ataques recentes perto). Medidas: s.postos = {turnos, portao, balcao}; s.tot.postoBloqueio conta saques
     agravados. cfg.postos=0 desliga. Não cria muralha nem casa: usa as que existem (works.js). */
const Postos = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120,SHIFT=3,KINDS=new Set(['duty']);
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const P=s=>s.postos??={turnos:0,portao:0,balcao:0};
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function init(s){P(s)}
  const vago=(s,site)=>site.kind==='fund'?!(site.guardUntil>s.frame):!(site.dutyUntil>s.frame);
  function options(s,a,ctx){
    if(s.cfg.postos===0||!a.adult||a.pregnant||(a.energy??100)<45||Life.isNight(s))return;
    const V=ctx.V;
    for(const f of s.world.funds||[]){
      if(!f.built||!(f.wall>0)||!vago(s,f))continue;
      const dep=(a.fund===f.id?1:.3),stock=s.econ.foodOf(f.stock),risk=clamp((s.pol?.recentRaids||0)/3+(s.tot?.raidsNear?.[f.id]||0)/4);
      const worth=dep*clamp(stock/ (6*max(1,s.agents.filter(b=>!b.dead&&b.fund===f.id).length)))*(.4+.6*max(.3,risk));
      // O turno vale também pelo que o portão guarda: estoque × valor da comida × risco, ponderado por quanto o fundo é meu.
      // Sem isto o benefício trava em ~1,4 e um turno de 3 min (custo ~2,5) nunca compensa, por maior que seja o fundo (#516).
      const guard=s.cfg.dutyEstoque===0?0:dep*min(6,stock*(V.f||.4)*.05*(.3+risk));
      const v=.1+1.2*worth+guard+.2*(a.solidarity??.5)+(typeof PapelFundo!=='undefined'?PapelFundo.motivo(s,a,f,ctx):0)-ctx.work(SHIFT)-.4*ctx.travel(f)-.3*(V.s||.3);
      if(worth>.12&&v>0)ctx.consider({kind:'duty',site:f,post:'portao',t:SHIFT},v);
    }
    for(const w of s.works||[]){
      if(w.type!=='casacomercio'||!w.done||w.keeper!==a.id||!vago(s,w))continue;
      const v=.3+.4*(a.solidarity??.5)-ctx.work(SHIFT)-.4*ctx.travel(w);
      if(v>0)ctx.consider({kind:'duty',site:w,post:'balcao',t:SHIFT},v);
    }
  }
  function finish(s,a,t){
    if(t.kind!=='duty'||s.cfg.postos===0)return 0;
    const site=t.site;if(!site||dist(a,site)>110||!vago(s,site))return 0;
    const until=s.frame+SHIFT*FPM;
    if(t.post==='portao'){site.guardUntil=until;site.guardId=a.id;P(s).portao++}
    else{site.dutyUntil=until;P(s).balcao++}
    P(s).turnos++;tally(s,'postoTurno');
    s.emit('build',a.id,a.name+' assumiu o turno no '+(t.post==='portao'?'portão do fundo '+(site.id+1):'balcão da casa de comércio')+'.',0,site.x,site.y);
    a.detail='De turno no '+(t.post==='portao'?'portão':'balcão')+'.';return 1;
  }
  function label(s,a,t){return [t.post==='portao'?'De guarda no portão':'No balcão da casa de comércio','guard']}
  // Há guarda de turno no fundo? Usada no custo de saquear (polity.js).
  function gate(s,site){
    if(s.cfg.postos===0||!site||site.kind!=='fund'||!(site.guardUntil>s.frame))return 0;
    tally(s,'postoBloqueio');return 1;
  }
  const on=(s,w)=>s.cfg.postos!==0&&w?.dutyUntil>s.frame;
  function summary(s){return {...P(s)}}
  return {KINDS,init,options,finish,label,gate,on,summary};
})();
// Registro do módulo sem editar a linha MODS de economy.js (docs/GIT_PROTOCOLO.md §7.3).
(globalThis.EntrevalesMods??=[]).push({nome:'Postos',ordem:100,mod:Postos});
