/* Fogueiras: objetos próprios, construídos em qualquer lugar, que precisam ser alimentados para continuar acesas.
   Um fundo comum NÃO é definido por fogueira (é depósito); uma fogueira pode ou não ficar perto de um fundo e, se ficar, serve a ele.
     madeira   barata (1,2 de madeira); queima o combustível e, se este acaba, a fogueira some;
     pedra     custa pedra e um pouco de madeira; quando o combustível acaba só se apaga, e pode ser reacendida depois com madeira;
   Cozinhar, defumar, fundir etc. (technic.js) usam a fogueira acesa mais próxima quando está mais perto que o abrigo.
   Quem se reúne junto de uma fogueira acesa cria laços. Cada pessoa decide por si construir, alimentar e reacender;
   quem usa, é dono ou participa do fundo ao lado tem mais motivo. cfg.fogueiras=0 desliga. Contadores s.tot.fire*.
   Obrigações (s.fireDuties): ninguém é obrigado de fora. Alguém propõe e os afetados aceitam ou não.
     alcance    'hearth' (uma fogueira específica), 'group' (as fogueiras de um grupo) ou 'any' (fogueiras em geral);
     quem       'one' (uma pessoa), 'members' (membros de um grupo) ou 'all' (quem usa/mora por perto);
   Quem tem a obrigação alimenta a fogueira antes (limite mais alto de combustível) e com mais empenho; se a fogueira quase morre
   e alguém obrigado ao alcance não alimentou, as testemunhas perdem confiança nele; obrigação que ninguém cumpre é revogada. */
const Fogueiras = (() => {
  'use strict';
  const {min,max,hypot,floor,round}=Math;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const KINDS=new Set(['buildfire','feedfire','relight']);
  const CAP={wood:24,stone:48},PER_WOOD=4;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const H=s=>s.hearths??=[];
  const live=s=>H(s).filter(h=>!h.dead);
  const DUT=s=>s.fireDuties??=[];
  function init(s){s.hearths=[];s.hearthSerial=0;s.fireDuties=[];s.dutySerial=0}
  // Fogueiras acesas (para as que prendem instalações, só as de pedra).
  const lit=(s,durable)=>live(s).filter(h=>h.lit&&(!durable||h.type==='stone'));
  function used(s,a,h){if(h&&h.users)h.users.set(a.id,s.frame)}
  // Com fera (n), a fogueira espanta a 180 px (SPEC §24.3, #84) e o urso não liga para ela (só tocha); cfg.hearthRepel=0 volta aos 75 px para todos.
  function lightAt(s,p,n=null){
    if(s.cfg.fireTactics===0)return false;
    if(s._nightLights?.frame!==s.frame){
      const sources=lit(s).map(h=>({pos:h,r:75,hearth:true}));
      for(const a of s.agents)if(!a.dead&&s.econ.toolTier(a,'torch'))sources.push({pos:a,r:60});else if(!a.dead&&s.cfg.velas!==0&&s.econ.toolTier(a,'candle'))sources.push({pos:a,r:35});
      if(typeof Eletricidade!=='undefined')for(const w of Eletricidade.luzes(s))sources.push({pos:w,r:Eletricidade.R_LUZ});
      s._nightLights={frame:s.frame,sources};
    }
    const rep=n&&(s.cfg.hearthRepel!==0||UrsoInvasao.on(s)&&n.species==='urso'),bear=rep&&n.species==='urso';
    return s._nightLights.sources.some(L=>L.hearth&&rep?!bear&&dist(L.pos,p)<180:dist(L.pos,p)<L.r);
  }
  function fireNeed(s,a){
    let n=0;
    for(const id of a.tech||[]){const r=s.tech?.byId.get(id);if(r?.fire)n++}
    let v=min(1,n/2);
    const f=s.world.funds.find(f=>f.built&&dist(f,a)<240);
    if(f)v+=.2;
    if(Life.isNight(s))v+=.15+(s.cfg.fireTactics===0?0:.35*min(1,(a.danger||0)));
    // Quem quer cozinhar e não tem fogo por perto (cuisine.js: a.cookWant) também precisa de uma fogueira.
    v+=min(.6,a.cookWant||0);
    if(typeof Pavor!=='undefined')v+=Pavor.need(s,a);
    return min(1.3,v);
  }
  function anchor(s,a){
    const f=s.world.funds.find(f=>f.built&&dist(f,a)<220);
    if(f)return {x:round(f.x+(s.rng()-.5)*80),y:round(f.y+12+s.rng()*22),kind:'spot',uid:'spotF'};
    return {x:round(a.cave.x+(s.rng()-.5)*60),y:round(a.cave.y+14+s.rng()*18),kind:'spot',uid:'spotF'};
  }
  // ---------- Obrigações ----------
  function applies(s,d,a,h){
    if(d.scope==='hearth'&&d.hid!==h.id)return false;
    if(d.scope==='group'&&(h.group==null||h.group!==d.gid))return false;
    if(d.who==='one')return a.id===d.aid;
    if(d.who==='members')return a.group===d.gid;
    return true;
  }
  const ancestral=(s,h)=>typeof AncestralFire!=='undefined'&&AncestralFire.ancestor(s,h);
  const faith=(s,a,h)=>typeof AncestralFire!=='undefined'?AncestralFire.faith(s,a,h):0;
  const dutiesFor=(s,a,h)=>DUT(s).filter(d=>d.active&&applies(s,d,a,h));
  const dutyWeight=(s,a,h)=>{const L=dutiesFor(s,a,h);if(!L.length)return 0;const w=.45+.5*(a.solidarity??.5)+.3*(a.strategy?.discipline??.5);return w*(1+.2*(L.length-1))};
  function describe(s,d){
    const sc=d.scope==='any'?'fogueiras em geral':d.scope==='group'?'fogueiras do grupo '+(d.gid+1):'uma fogueira específica';
    const who=d.who==='one'?(s.all[d.aid]?.name||'alguém'):d.who==='members'?'os membros do grupo '+(d.gid+1):'todos que as usam';
    return who+' cuida'+(d.who==='one'?'':'m')+(d.scope==='hearth'?' de ':' das ')+sc+(d.minFrac?' (reabastece abaixo de '+Math.round(d.minFrac*100)+'%)':'');
  }
  const dutiesOn=(s,h)=>DUT(s).filter(d=>d.active&&(d.scope==='any'||(d.scope==='hearth'&&d.hid===h.id)||(d.scope==='group'&&h.group===d.gid)));
  function adopt(s,proposer,d,voters,need,txt){
    let yes=0,n=0;
    for(const b of voters){
      if(b.dead||!b.adult)continue;n++;
      const use=(b.stock.w||0)+(b.cave.stock.w||0)>=1?.15:-.15;
      const p=.2+.45*(b.solidarity??.5)+.25*(b.strategy?.discipline??.5)+.2*((b.ties.get(proposer.id)||0)>.3?1:0)+use;
      if(need===0||s.rng()<p)yes++;
    }
    if(n<1||yes/n<need)return false;
    d.id=s.dutySerial++;d.active=true;d.born=s.frame;d.fed=0;d.missed=0;d.by=proposer.id;DUT(s).push(d);
    tally(s,'fireDuty');tally(s,'fireDuty_'+d.scope);
    s.emit('build',proposer.id,txt+(n>1?' ('+yes+' de '+n+' concordaram)':'')+'.',1,proposer.x,proposer.y);
    return true;
  }
  function propose(s){
    const hs=live(s),D=DUT(s);if(!hs.length)return;
    const adults=s.agents.filter(a=>!a.dead&&a.adult);
    const best=L=>L.reduce((m,a)=>!m||(a.solidarity??.5)>(m.solidarity??.5)?a:m,null);
    // 1. Individual: quem faz a fogueira se compromete a mantê-la.
    for(const h of hs){
      const o=s.all[h.owner];if(!o||o.dead)continue;
      if(D.some(d=>d.active&&d.scope==='hearth'&&d.hid===h.id&&d.who==='one'&&d.aid===o.id))continue;
      if(s.rng()<.25+.5*(o.strategy?.discipline??.5))
        adopt(s,o,{scope:'hearth',hid:h.id,who:'one',aid:o.id,minFrac:.5},[o],0,o.name+' assumiu cuidar da própria fogueira');
    }
    // 2. Grupo: membros combinam cuidar das fogueiras do grupo.
    const byG=new Map();for(const a of adults)if(a.group>=0){if(!byG.has(a.group))byG.set(a.group,[]);byG.get(a.group).push(a)}
    for(const [gid,mem] of byG){
      if(mem.length<3||D.some(d=>d.active&&d.scope==='group'&&d.gid===gid))continue;
      if(!hs.some(h=>h.group===gid))continue;
      const who=best(mem);
      adopt(s,who,{scope:'group',gid,who:'members',minFrac:.45},mem,.5,who.name+' propôs que o grupo '+(gid+1)+' cuide das fogueiras do grupo');
    }
    // 3. Em geral: depois de várias fogueiras perdidas, a comunidade combina cuidar de todas.
    const lost=(s.tot?.fireDied||0)+(s.tot?.fireOut||0);
    if(lost>=3&&adults.length>=8&&!D.some(d=>d.active&&d.scope==='any')&&s.rng()<.35){
      const who=best(adults);
      adopt(s,who,{scope:'any',who:'all',minFrac:.4},adults,.55,who.name+' propôs que todos ajudem a manter as fogueiras acesas');
    }
    // 4. Específica: o dono (ou os vizinhos) pede a alguém de confiança que cuide da fogueira abandonada.
    for(const h of hs){
      if(!h.lit||h.fuel/CAP[h.type]>.4||s.frame-(h.lastFed||h.born)<8*FPM)continue;
      if(D.some(d=>d.active&&d.scope==='hearth'&&d.hid===h.id&&d.who==='one'&&s.all[d.aid]&&dist(s.all[d.aid],h)<300))continue;
      const o=s.all[h.owner];
      const near=adults.filter(a=>a.id!==h.owner&&dist(a,h)<220&&((o&&(o.ties.get(a.id)||0)>.25)||h.users.has(a.id)));
      const v=best(near);if(!v)continue;
      adopt(s,o&&!o.dead?o:v,{scope:'hearth',hid:h.id,who:'one',aid:v.id,minFrac:.5},[v],.5,(o&&!o.dead?o.name:'Os vizinhos')+' pediu a '+v.name+' que cuidasse de uma fogueira');
    }
  }
  // Cobrança: fogueira prestes a morrer com obrigado por perto que não a alimentou perde-lhe a confiança.
  function audit(s,only=null){
    for(const h of only?[only]:live(s)){
      if(!h.lit||h.fuel/CAP[h.type]>.2)continue;
      if(ancestral(s,h)){if(h.ancestralAuditAt===s.frame)continue;h.ancestralAuditAt=s.frame;}
      for(const d of dutiesOn(s,h)){
        const bound=s.agents.filter(a=>!a.dead&&a.adult&&applies(s,d,a,h)&&dist(a,h)<260);
        if(!bound.length)continue;
        if(h.lastFedBy!=null&&s.frame-(h.lastFed||0)<5*FPM&&bound.some(a=>a.id===h.lastFedBy))continue;
        d.missed++;tally(s,'fireDutyMissed');
        const cul=bound.filter(a=>(a.stock.w||0)+(a.cave.stock.w||0)>=1).sort((x,y)=>dist(x,h)-dist(y,h))[0];
        if(cul){
          for(const b of s.agents)if(b!==cul&&!b.dead&&dist(b,h)<160){Social.observe?.(s,b,cul.id,false,.8);Social.tie?.(b,cul,-.04)}
          tally(s,'fireDutyBroken');
          // Sanção moderada (#70): deixou apagar tendo lenha. Repõe 2× madeira (dívida que pesa na escolha de alimentar) e assume o próximo turno de guarda.
          if(s.cfg.fireSanctions!==0){
            cul.fireDebt=(cul.fireDebt||0)+2;tally(s,'fireSanc_moderada');
            if(!DUT(s).some(x=>x.active&&x.scope==='hearth'&&x.hid===h.id&&x.who==='one'&&x.aid===cul.id))
              adopt(s,cul,{scope:'hearth',hid:h.id,who:'one',aid:cul.id,minFrac:.5},[cul],0,cul.name+' deixou a fogueira apagar, deve repor lenha e assumiu o próximo turno de guarda');
          }
        }
      }
    }
    for(const d of DUT(s)){
      if(!d.active)continue;
      const gone=(d.scope==='hearth'&&!live(s).some(h=>h.id===d.hid))||(d.who==='one'&&(!s.all[d.aid]||s.all[d.aid].dead))||(d.who==='members'&&!s.agents.some(a=>!a.dead&&a.group===d.gid));
      if(gone||(d.missed>=5&&d.fed<d.missed)){d.active=false;tally(s,gone?'fireDutyEnded':'fireDutyRevoked')}
    }
  }
  const projectOn=s=>Valor.on(s)&&s.cfg.valorFogueira!==0;
  // Per minute of usable flame: lighting/safety, saved cooking ignition,
  // and the ties actually formed when nearby people gather around the hearth.
  function flameFlow(s,a,ctx,site){
    const V=ctx.V,home=dist(a.cave,site),here=dist(a,site);
    const reach=max(0,1-min(home,here)/180);
    const other=live(s).some(h=>h!==site&&h.lit&&dist(h,site)<130);
    if(other)return 0;
    const torch=s.econ.toolTier(a,'torch');
    const fear=typeof Pavor!=='undefined'?Pavor.need(s,a):0;
    const dark=Life.isNight(s)?1:.5;
    const light=s.cfg.fireTactics===0||torch?0:dark*(.15+.35*min(1,a.danger||0)+fear)*ctx.work(1);
    const around=s.agents.filter(b=>b!==a&&!b.dead&&dist(b,site)<60).length;
    const company=.03*min(3,around)*(a.solidarity??.5)*(V.f??.5);
    const rate=(a.cave.cookRate||0)*Math.exp(-max(0,s.frame-(a.cave.cookAt||0))/(30*FPM))/30;
    const cooking=max(rate,min(.8,a.cookWant||0)/5)*.8*(V.w??.3);
    return reach*(light+company+cooking);
  }
  function flameValue(s,a,ctx,site,{fuel,cost,t,stake=0,chance=1}){
    return Valor.projeto(s,a,{fluxoPorMin:flameFlow(s,a,ctx,site),vida:Math.max(0,fuel),
      custoMaterial:cost,custoTurno:ctx.work(t)+ctx.travel(site),chanceTerminar:chance})+stake;
  }
  function options(s,a,ctx){
    if(s.cfg.fogueiras===0||!a.adult||a.pregnant)return;
    if(s.frame<(a.fireAt||0))return;
    a.fireAt=s.frame+floor(FPM*(.4+1.2*s.rng()));
    const w=(a.stock.w||0)+(a.cave.stock.w||0),st=(a.stock.s||0)+(a.cave.stock.s||0);
    const hs=live(s),need=fireNeed(s,a);
    const usable=hs.filter(h=>h.lit||h.type==='stone'||!ancestral(s,h));
    // 1. Construir onde ainda não há fogueira por perto.
    if(w>=1.5&&usable.length<max(3,floor(s.agents.length/3))){
      const where=anchor(s,a);
      if(!usable.some(h=>dist(h,where)<130)&&(typeof Knowledge==='undefined'||Knowledge.canIgnite(s,a,where))){
        // Fogueiras de madeira que já se apagaram por aqui empurram para a de pedra, que dura e reacende.
        const lost=min(.5,.05*((s.tot?.fireDied)||0)+.12*((s.tot?.fireSpark)||0));
        const type=st>=2&&(a.strategy?.discipline??.5)+.5*s.rng()+lost>.7?'stone':'wood';
        const v=.25+.6*need+(type==='stone'?.2:0)+.3*a.cul[2]+.2*(a.solidarity??.5)-.2*(ctx.V.w||.3)-ctx.work(.4)-.4*ctx.travel(where);
        if(projectOn(s)){
          const vw=ctx.V.w??.3,vs=ctx.V.s??.3;
          ctx.consider({kind:'buildfire',site:where,ftype:'wood',t:.4},
            flameValue(s,a,ctx,where,{fuel:10,cost:1.2*vw,t:.4}));
          if(st>=2){
            const remaining=Valor.horizonte(s,a);
            // Stone remains after the initial flame: later relights use .5 wood
            // rather than paying for another wooden hearth.
            const next=max(0,remaining-8);
            const saved=next/10*.7*vw;
            const sparks=(s.cfg.fogSpark??.003)*(s.dryAt?s.dryAt(where):1)*1.2*(ctx.V.f??.5)*remaining;
            ctx.consider({kind:'buildfire',site:where,ftype:'stone',t:.4},
              flameValue(s,a,ctx,where,{fuel:8,cost:vw+2*vs,t:.4,stake:saved+sparks}));
          }
        }else ctx.consider({kind:'buildfire',site:where,ftype:type,t:.4},v);
      }
    }
    // 2. Alimentar ou reacender.
    for(const h of hs){
      if(dist(a,h)>520)continue;
      const recent=s.frame-(h.users.get(a.id)??-1e9)<12*FPM;
      const fund=h.fund!=null?s.world.funds[h.fund]:null;
      const member=fund&&(a.group>=0&&fund.group===a.group||dist(a,fund)<220);
      const duty=dutyWeight(s,a,h),belief=faith(s,a,h),sacred=belief*Math.max(0,a.vAvg??1);
      const stake=(h.owner===a.id?.5:0)+(recent?.5:0)+(member?.35:0)+(h.users.size>1?.25*(a.solidarity??.5):0)+duty+sacred;
      if(h.lit){
        const low=1-h.fuel/CAP[h.type];
        const thr=(duty?1-Math.max(...dutiesFor(s,a,h).map(d=>d.minFrac||.5)):.45)*(1-.5*belief);
        if(low<thr||w<1)continue;
        const legacy=.15+.55*low+.7*stake+(a.fireDebt>0?.8*min(1,a.fireDebt/2):0)-.8*(ctx.V.w||.3)-ctx.work(.25)-.5*ctx.travel(h);
        const wood=min(w,1.5,(CAP[h.type]-h.fuel)/PER_WOOD);
        const extension=min(wood*PER_WOOD,max(0,Valor.horizonte(s,a)-h.fuel));
        const debt=a.fireDebt>0?.8*min(1,a.fireDebt/2):0;
        ctx.consider({kind:'feedfire',site:h,t:.25},projectOn(s)?
          flameValue(s,a,ctx,h,{fuel:extension,cost:wood*(ctx.V.w??.3),t:.25,stake:duty+debt+sacred}):legacy);
      }else if(w>=.5&&(ancestral(s,h)?AncestralFire.canRestore(s,a,h)&&(h.type==='stone'||belief>0):h.type==='stone'&&(typeof Knowledge==='undefined'||Knowledge.canIgnite(s,a,h)))){
        const legacy=.1+.5*need+.6*stake-.5*(ctx.V.w||.3)-ctx.work(.25)-.5*ctx.travel(h);
        ctx.consider({kind:'relight',site:h,t:.25},projectOn(s)?
          flameValue(s,a,ctx,h,{fuel:4,cost:.5*(ctx.V.w??.3),t:.25,stake:duty+sacred}):legacy);
      }
    }
  }
  // Fogo de cozinha (cuisine.js/technic.js): quem cozinha sem fogo por perto acende um pequeno em casa.
  // A lenha já foi gasta e contada por quem chama; aqui só nasce (ou se reaviva) a fogueira, com 'fuel' de chama.
  function kindle(s,a,site,fuel,type){
    if(s.cfg.fogueiras===0)return null;
    let h=live(s).find(x=>dist(x,site)<110&&(!ancestral(s,x)||x.lit||AncestralFire.canRestore(s,a,x)));
    if(typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,a,site)&&!(h&&ancestral(s,h)&&AncestralFire.canRestore(s,a,h)))return null;
    if(h){if(type==='stone'&&h.type!=='stone'){h.type='stone';tally(s,'fireBuilt_stone')}if(!h.lit){h.lit=true;h.fuel=0;tally(s,'fireRelit');if(typeof AncestralFire!=='undefined'){if(ancestral(s,h))AncestralFire.restored(s,a,h);else AncestralFire.inherit(s,a,h)}}h.fuel=min(CAP[h.type],h.fuel+fuel);used(s,a,h);return h}
    h={id:s.hearthSerial++,uid:'H'+s.hearthSerial,kind:'hearth',type:type==='stone'?'stone':'wood',x:round(site.x),y:round(site.y),fuel,lit:true,owner:a.id,fund:null,born:s.frame,users:new Map([[a.id,s.frame]]),fed:0,dead:false,group:a.group>=0?a.group:null};
    const f=s.world.funds.find(f=>f.built&&dist(f,h)<90);if(f)h.fund=f.id;
    s.register(h);H(s).push(h);if(typeof AncestralFire!=='undefined')AncestralFire.inherit(s,a,h);
    tally(s,'fireBuilt');tally(s,'fireBuilt_'+h.type);tally(s,'fireCook');
    return h;
  }
  function finish(s,a,t){
    const E=s.econ;
    if(t.kind==='buildfire'){
      if(typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,a,t.site))return 0;
      if(typeof Technic!=='undefined'&&Technic.ignite){const ig=Technic.ignite(s,a,t.site);if(!ig.ok){a.detail='Tentou acender uma fogueira por '+ig.method+', sem conseguir.';return 0}}
      const type=t.ftype==='stone'?'stone':'wood';
      const w=(a.stock.w||0)+(a.cave.stock.w||0),st=(a.stock.s||0)+(a.cave.stock.s||0);
      if(live(s).some(h=>dist(h,t.site)<110&&(h.lit||h.type==='stone'||!ancestral(s,h))))return 0;
      if(type==='stone'?(st<2||w<1):w<1.2)return 0;
      if(type==='stone'){s.acc.input.s+=E.use(a,'s',2);s.acc.input.w+=E.use(a,'w',1)}else s.acc.input.w+=E.use(a,'w',1.2);
      const h={id:s.hearthSerial++,uid:'H'+s.hearthSerial,kind:'hearth',type,x:round(t.site.x),y:round(t.site.y),fuel:type==='stone'?8:10,lit:true,owner:a.id,fund:null,born:s.frame,users:new Map([[a.id,s.frame]]),fed:0,dead:false,group:a.group>=0?a.group:null};
      const f=s.world.funds.find(f=>f.built&&dist(f,h)<90);if(f)h.fund=f.id;
      s.register(h);H(s).push(h);if(typeof AncestralFire!=='undefined')AncestralFire.inherit(s,a,h);
      tally(s,'fireBuilt');tally(s,'fireBuilt_'+type);if(f)tally(s,'fireAtFund');
      s.emit('build',a.id,a.name+' acendeu uma fogueira de '+(type==='stone'?'pedra':'madeira')+(f?' junto ao fundo '+(f.id+1):'')+'.',1,h.x,h.y);
      a.detail='Acendeu uma fogueira.';return 1;
    }
    const h=t.site;if(!h||h.dead)return 0;
    if(t.kind==='feedfire'){
      if(ancestral(s,h)&&!h.lit)return 0;
      const room=(CAP[h.type]-h.fuel)/PER_WOOD;if(room<.3)return 0;
      const x=E.use(a,'w',min(1.5,room));if(x<EPS)return 0;
      s.acc.input.w+=x;h.fuel=min(CAP[h.type],h.fuel+x*PER_WOOD);h.fed++;h.lastFed=s.frame;h.lastFedBy=a.id;used(s,a,h);(h.contrib??=new Map()).set(a.id,(h.contrib.get(a.id)||0)+x);if(a.fireDebt>0)a.fireDebt=max(0,a.fireDebt-x);
      for(const d of dutiesFor(s,a,h)){d.fed++;tally(s,'fireDutyDone')}
      tally(s,'fireFeed');tally(s,'fireWood',x);if(typeof AncestralFire!=='undefined')AncestralFire.fed(s,h,x);
      a.detail='Alimentou a fogueira.';return 1;
    }
    if(t.kind==='relight'){
      const sacred=ancestral(s,h);
      if(h.lit)return 0;
      if(sacred?(dist(a,h)>65||!AncestralFire.canRestore(s,a,h)):typeof Knowledge!=='undefined'&&!Knowledge.canIgnite(s,a,t.site))return 0;
      if(typeof Technic!=='undefined'&&Technic.ignite){const ig=Technic.ignite(s,a,h);if(!ig.ok){a.detail='Tentou reacender a fogueira por '+ig.method+', sem conseguir.';return 0}}
      const x=E.use(a,'w',.5);if(x<EPS)return 0;
      s.acc.input.w+=x;h.fuel=2+x*PER_WOOD;h.lit=true;used(s,a,h);
      tally(s,'fireRelit');tally(s,'fireWood',x);
      if(typeof AncestralFire!=='undefined'){if(sacred){AncestralFire.wood(s,h,x);AncestralFire.restored(s,a,h)}else AncestralFire.inherit(s,a,h)}
      if(!sacred)s.emit('build',a.id,a.name+' reacendeu uma fogueira de pedra.',1,h.x,h.y);
      a.detail='Reacendeu a fogueira.';return 1;
    }
    return 0;
  }
  function label(s,a,t){
    return t.kind==='buildfire'?['Armando uma fogueira','build']:t.kind==='feedfire'?['Alimentando a fogueira','wood']:['Reacendendo a fogueira','fire'];
  }
  // Sanções graduadas do fogo (SPEC §26.2, #70). Leve: quem usa o calor há 8+ min sem nunca ter trazido lenha, tendo lenha, é advertido (os que estão perto
  // o veem mal; sem multa). Moderada: em audit() (dívida de 2× lenha + guarda). Grave: wergeld por fagulha (ver minute). Crime: arson().
  // cfg.fireSanctions=0 desliga tudo isto.
  function sanctions(s){
    if(s.cfg.fireSanctions===0)return;
    for(const h of live(s)){
      if(!h.lit||!h.heat)continue;
      const ruled=dutiesOn(s,h).length>0||h.fund!=null;
      for(const [id,m] of h.heat){
        const a=s.all[id];if(!a||a.dead){h.heat.delete(id);continue}
        if(m<8)continue;
        if(ruled&&!(h.contrib?.get(id)>0)&&id!==h.owner&&(a.stock.w||0)+(a.cave.stock.w||0)>=1){
          tally(s,'fireSanc_leve');a.fireWarns=(a.fireWarns||0)+1;
          for(const b of s.agents)if(b!==a&&!b.dead&&dist(b,h)<120)Social.observe?.(s,b,a.id,false,.4);
        }
        h.heat.set(id,0);
      }
    }
  }
  // Crime pirotécnico (SPEC §26.2): incêndio doloso contra o próprio grupo. Ainda sem agente que o cometa (vira gancho de #60/#66):
  // marca o culpado como fora-da-lei por 60 min, com desprezo de quem está perto, e conta.
  function arson(s,culprit,victim,site){
    if(s.cfg.fireSanctions===0||!culprit)return false;
    if(!(culprit.group>=0&&victim&&victim.group===culprit.group))return false;
    culprit.outlawUntil=s.frame+60*FPM;tally(s,'fireSanc_crime');
    for(const b of s.agents)if(b!==culprit&&!b.dead&&dist(b,site||culprit)<260){Social.observe?.(s,b,culprit.id,false,1.5);Social.tie?.(b,culprit,-.15)}
    s.emit('betray',culprit.id,culprit.name+' incendiou de propósito contra o próprio grupo e foi declarado fora da lei.',1,(site||culprit).x,(site||culprit).y);
    return true;
  }
  function minute(s,acc){
    if(s.cfg.fogueiras===0)return;
    for(const h of live(s)){const o=s.all[h.owner];if(o&&!o.dead&&o.group>=0&&!ancestral(s,h))h.group=o.group;const f=h.fund!=null?s.world.funds[h.fund]:null;if(h.group==null&&f?.group>=0)h.group=f.group}
    if(Math.floor(s.frame/FPM)%2===0){propose(s);audit(s);sanctions(s)}
    for(const h of live(s)){
      if(!h.lit)continue;
      h.fuel-=1;tally(s,'fireMin');
      // Fagulha rasteira (SPEC §26.2, #71): fogueira de madeira acesa solta fagulhas que podem pegar numa árvore por perto, mais com tempo seco
      // e com a brasa cheia. A de pedra, cercada, não solta (o risco evitado é contado). Quem a alimentou por último é o suspeito (h.lastFedBy).
      // cfg.fogSpark = chance por minuto (padrão .003); 0 desliga.
      const sp=(s.cfg.fogSpark??.003);
      if(sp>0&&h.lit){
        const dry=(s.dryAt?s.dryAt(h):1)*(1+.5*Math.max(0,h.fuel/CAP[h.type]-.6));
        if(h.type==='stone')tally(s,'fireSparkAvoided',sp*dry);
        else if(s.rng()<sp*dry){
          let tr=null,td=75;
          for(const o of s.objects.values())if(o.kind==='tree'&&!o.burning&&!o.regrow&&!o.removed){const d=dist(o,h);if(d<td){td=d;tr=o}}
          if(tr&&Life.ignite(s,tr,1,h.lastFedBy??h.owner,false)){tally(s,'fireSpark');h.sparked=(h.sparked||0)+1;
            // Sanção grave (#70): wergeld. O suspeito paga até 1,2 de comida a quem tem a posse da árvore (ou ao dono da fogueira).
            if(s.cfg.fireSanctions!==0){
              const sus=s.all[h.lastFedBy??h.owner],po=typeof Social.owner==='function'?Social.owner(s,tr):null,own=(po&&s.all[po.id])||s.all[h.owner];
              if(sus&&!sus.dead&&own&&!own.dead&&own.id!==sus.id){
                const k=s.econ.FOOD.find(k=>(sus.stock[k]||0)>=.3);
                if(k){const x=Math.min(1.2,sus.stock[k]);s.econ.give(sus,own,k,x);tally(s,'fireSanc_grave');tally(s,'fireWergeld',x)}
              }
            }s.emit('fire',h.lastFedBy??h.owner,'Uma fagulha de fogueira de madeira pegou numa árvore.',1,tr.x,tr.y)}
        }
      }
      // Reunidos em volta do fogo: laços entre quem está perto.
      const around=s.agents.filter(a=>!a.dead&&dist(a,h)<60);
      // Calor usado sem trazer lenha (SPEC §26.2, #70): minutos junto ao fogo de quem nunca o alimentou. Alimenta a sanção leve (sanctions).
      for(const b of around)if(b.adult){(h.heat??=new Map()).set(b.id,(h.heat.get(b.id)||0)+1)}
      if(around.length>=2){
        tally(s,'fireGather',around.length);
        for(let i=0;i<min(4,around.length);i++){const b=around[i],c=around[(i+1)%around.length];if(b!==c)Social.tie?.(b,c,.03)}
      }
      if(h.fuel<=0){
        if(ancestral(s,h)){audit(s,h);AncestralFire.out(s,h,true);tally(s,'fireOut');continue;}
        h.fuel=0;h.lit=false;
        if(h.type==='wood'){h.dead=true;s.objects.delete(h.uid);tally(s,'fireDied');s.emit('burn',h.owner,'Uma fogueira de madeira se apagou e acabou.',0,h.x,h.y)}
        else{tally(s,'fireOut');s.emit('burn',h.owner,'Uma fogueira de pedra se apagou; as pedras ficaram para reacender.',0,h.x,h.y)}
      }
    }
    for(const h of live(s))for(const [id,f] of h.users)if(s.frame-f>40*FPM)h.users.delete(id);
  }
  function summary(s){
    const t=s.tot||{},hs=live(s);
    return {vivas:hs.length,acesas:hs.filter(h=>h.lit).length,pedra:hs.filter(h=>h.type==='stone').length,juntoDeFundo:hs.filter(h=>h.fund!=null).length,
      construidas:t.fireBuilt||0,fagulhas:t.fireSpark||0,sancoes:{leve:t.fireSanc_leve||0,moderada:t.fireSanc_moderada||0,grave:t.fireSanc_grave||0,crime:t.fireSanc_crime||0},wergeld:+(t.fireWergeld||0).toFixed(2),fagulhaEvitada:+(t.fireSparkAvoided||0).toFixed(2),madeiraQueimada:+(t.fireWood||0).toFixed(1),alimentacoes:t.fireFeed||0,reacendidas:t.fireRelit||0,sumiram:t.fireDied||0,apagadas:t.fireOut||0,minutosAcesas:t.fireMin||0,
      ancestrais:{nascidas:t.ancestralBorn||0,alimentadas:t.ancestralFed||0,apagadas:t.ancestralOut||0,reacendidas:t.ancestralRelit||0,perdidas:t.ancestralLost||0,minutos:t.ancestralLitMin||0,madeira:t.ancestralWood||0,brasas:t.ancestralEmberSaved||0},
      obrigacoes:DUT(s).filter(d=>d.active).length,obrigacoesCriadas:t.fireDuty||0,porAlcance:{fogueira:t.fireDuty_hearth||0,grupo:t.fireDuty_group||0,geral:t.fireDuty_any||0},
      cumpridas:t.fireDutyDone||0,descumpridas:t.fireDutyMissed||0,culpados:t.fireDutyBroken||0,revogadas:t.fireDutyRevoked||0,encerradas:t.fireDutyEnded||0};
  }
  return {arson,lightAt,KINDS,CAP,init,options,finish,label,minute,lit,used,summary,live,dutiesOn,describe,kindle};
})();
