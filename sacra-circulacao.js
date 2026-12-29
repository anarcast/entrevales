/* SPEC §29: objetos fundacionais, perdas e acesso ao comércio registrado. */
const SacraCirculacao = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const KINDS=new Set(['preservesacra','profanesacra']);
  const names={fire:'Fogueira ancestral',tool:'Lâmina primordial',law:'Estela fundacional',seal:'Selo de argila'};
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const enabled=s=>s.cfg.sacraCirculacao!==0&&s.cfg.sacra!==0;
  const state=s=>s.sacraCirculacao??={objects:[],serial:0,losses:0,portTrades:0,portVolume:0,portRejected:0,registered:0,gifts:0,giftsAcross:0};
  const own=(a,k)=>CavernaUso.available(a,k);
  const group=(s,gid)=>s.groups.find(g=>g.id===gid);
  const ancestralOn=s=>typeof AncestralFire!=='undefined'&&AncestralFire.on(s);
  const exists=(s,gid,type)=>state(s).objects.some(o=>o.group===gid&&o.type===type&&(!(ancestralOn(s)&&type==='fire')||!o.dead));
  const key=o=>'sacra:'+o.uid;
  const sealOf=(s,h)=>state(s).objects.find(o=>o.uid===h.sacraSeal&&!o.dead);
  function create(s,a,type,site,extra={}){
    const S=state(s),o={id:S.serial++,uid:'sacra'+S.serial,kind:'sacra',type,group:a.group,owner:a.id,x:site.x,y:site.y,born:s.frame,dead:false,...extra};
    S.objects.push(o);s.register(o);
    for(const b of s.agents)if(!b.dead&&b.adult&&b.group===a.group&&dist(b,o)<180)Reify.bump(b,key(o),b===a?.35:.18);
    s.emit('build',a.id,a.name+' preservou '+names[type]+' para a comunidade.',1,o.x,o.y);
    return o;
  }
  function candidates(s,a){
    if(!enabled(s)||a.group<0||!a.adult||!group(s,a.group))return [];
    const L=[];
    if(!exists(s,a.group,'tool')){
      // Preservar uma ferramenta só quando há exemplar para continuar o trabalho.
      const k=['ks','ps','hs','ls'].find(k=>own(a,k)>=2);
      if(k)L.push({type:'tool',site:a.cave,k,n:1});
    }
    if(Lang.level(s,a)<4)return L;
    const h=(s.arch?.houses||[]).find(h=>!h.dead&&h.group===a.group&&h.keeper===a.id);
    if(!h)return L;
    const rule=s.rules.find(r=>r.emergent&&r.scope===a.group&&r.kind!=='property'&&r.opinion>=.55);
    if(rule&&!exists(s,a.group,'law')&&own(a,'a')>=.3)L.push({type:'law',site:h,k:'a',n:.3,rule});
    if(h.regs>0&&!exists(s,a.group,'seal')&&own(a,'a')>=.2)L.push({type:'seal',site:h,k:'a',n:.2});
    return L;
  }
  function options(s,a,ctx){
    for(const x of candidates(s,a)){
      const witnesses=s.agents.filter(b=>!b.dead&&b.adult&&b.group===a.group&&dist(b,x.site)<180).length;
      const v=.25+.8*(a.cul[1]||0)+.5*(a.cul[2]||0)+.15*min(4,witnesses)-ctx.work(.35)-ctx.travel(x.site)-x.n*(ctx.V[x.k]||.1)*.6;
      ctx.consider({kind:'preservesacra',site:x.site,type:x.type,t:.35},v);
    }
    if(!enabled(s)||!Life.canFight(a)||a.pregnant)return;
    for(const o of state(s).objects){
      if(o.dead||(ancestralOn(s)&&o.type==='fire'&&o.waitingAt!=null)||!hostile(s,a,o)||dist(a,o)>500)continue;
      const defenders=s.agents.filter(b=>!b.dead&&b.group===o.group&&dist(b,o)<90&&Life.canFight(b)).length;
      const v=.6+.8*(a.boldness||0)+.35*(a.grudge.get(o.owner)||0)-.5*defenders-ctx.work(.25)-ctx.travel(o);
      ctx.consider({kind:'profanesacra',site:o,t:.25},v);
    }
  }
  function hostile(s,a,o){return a.group>=0&&a.group!==o.group&&(s.pol?.wars||[]).some(w=>!w.over&&((w.a===a.group&&w.b===o.group)||(w.b===a.group&&w.a===o.group)))}
  function finish(s,a,t){
    if(t.kind==='profanesacra'){
      const o=t.site;
      if(!enabled(s)||!o||o.dead||!state(s).objects.includes(o)||!hostile(s,a,o)||dist(a,o)>40||!Life.canFight(a)||(ancestralOn(s)&&o.type==='fire'&&o.waitingAt!=null))return 0;
      if(ancestralOn(s)&&o.type==='fire'&&o.anchor){
        AncestralFire.out(s,o.anchor,false);wait(s,o,a);a.detail='Profanou '+names[o.type]+'.';return 1;
      }
      if(o.type==='fire'&&o.anchor){
        o.anchor.lit=false;o.anchor.fuel=0;
        if(o.anchor.type==='wood'){o.anchor.dead=true;s.objects.delete(o.anchor.uid)}
      }
      lose(s,o,a);a.detail='Profanou '+names[o.type]+'.';return 1;
    }
    const x=candidates(s,a).find(x=>x.type===t.type&&x.site===t.site);
    if(!x)return 0;
    s.acc.input[x.k]+=s.econ.use(a,x.k,x.n);
    const o=create(s,a,x.type,x.site,{anchor:x.site,material:x.k,quantity:x.n,law:x.rule?JSON.parse(JSON.stringify({kind:x.rule.kind,label:x.rule.label,clause:x.rule.clause})):null});
    if(x.type==='seal')x.site.sacraSeal=o.uid;
    a.detail='Preservou '+names[x.type]+'.';return 1;
  }
  function impact(s,o,actor,allBelievers=false){
    if(actor&&!actor.dead)Conduct.sacraViolation(s,actor,o);
    for(const a of s.agents)if(!a.dead&&(allBelievers||a.group===o.group)){
      const belief=a.instBelief?.[key(o)]?.s||0;
      if(allBelievers&&!belief)continue;
      if(!actor)Reify.shock(a,key(o));
      a.sat=max(0,a.sat-8*belief);a.danger=min(1,(a.danger||0)+.15*belief);
      const leader=s.all[group(s,o.group)?.leader];
      if(leader&&leader!==a)Social.tie(a,leader,-.12*belief);
    }
  }
  function lose(s,o,actor,alreadyShocked=false){
    if(o.dead)return;
    o.dead=true;s.objects.delete(o.uid);state(s).losses++;
    if(!alreadyShocked)impact(s,o,actor);
    s.emit('destroy',actor?.id??null,names[o.type]+' foi perdido pela comunidade.',1,o.x,o.y);
  }
  function wait(s,o,actor){
    if(!AncestralFire.pause(s,o))return;
    impact(s,o,actor,true);
    s.emit('burn',actor?.id??null,'A fogueira ancestral apagou, e a comunidade espera uma brasa sua.',1,o.x,o.y);
  }
  function minute(s){
    if(!enabled(s))return;
    for(const h of s.hearths||[]){
      if(h.dead||!h.lit||h.group==null||exists(s,h.group,'fire'))continue;
      if(ancestralOn(s)&&!SacraHist.ancestralReady(s,h))continue;
      const owner=s.all[h.owner];
      const a=ancestralOn(s)?(s.agents.find(b=>!b.dead&&b.adult&&b.group===h.group&&dist(b,h)<90)||owner):owner;
      if(a&&!a.dead&&a.group===h.group){const o=create(s,a,'fire',h,{anchor:h});if(ancestralOn(s))AncestralFire.bind(s,o,h)}
    }
    for(const o of state(s).objects){
      if(o.dead)continue;
      const fire=(s.fires||[]).find(f=>dist(f,o)<24);
      if(ancestralOn(s)&&o.type==='fire'){
        const h=o.anchor;
        if(h&&!h.ancestralRoot&&!h.dead)AncestralFire.bind(s,o,h);
        if(fire&&h?.lit)AncestralFire.out(s,h,false);
        if(h?.dead||!h?.lit||fire){
          wait(s,o,fire&&s.all[fire.firedBy]);
          if(AncestralFire.forgotten(s,o)){
            if(h?.type==='wood'){h.dead=true;s.objects.delete(h.uid);(s.tot??={}).fireDied=(s.tot.fireDied||0)+1}
            if(h)delete h.ancestralRoot;
            (s.tot??={}).ancestralLost=(s.tot.ancestralLost||0)+1;lose(s,o,null,true);
          }
          continue;
        }
        AncestralFire.recover(s,o);(s.tot??={}).ancestralLitMin=(s.tot.ancestralLitMin||0)+1;
      }else if(o.anchor?.dead||o.type==='fire'&&!o.anchor?.lit||fire){lose(s,o,fire&&s.all[fire.firedBy]);continue}
      // Presença e uso públicos mantêm a memória; a perda continua irreversível.
      for(const a of s.agents)if(!a.dead&&a.adult&&a.group===o.group&&dist(a,o)<90)Reify.bump(a,key(o),.035);
    }
  }
  // O selo é prova pública da origem do documento, não requisito para pactos informais.
  function register(s,h,p){
    if(!enabled(s))return;
    const seal=sealOf(s,h);if(!seal)return;
    p.reg.seal=seal.uid;state(s).registered++;
    for(const side of ['a','b']){const a=Social.repOf(s,p,side);if(a&&!a.dead)Reify.bump(a,key(seal),.12)}
  }
  function port(s,a,b){
    if(!enabled(s)||a.group<0||b.group<0||a.group===b.group)return null;
    const pair=min(a.group,b.group)+'/'+max(a.group,b.group);
    const p=(s.pol?.markets||[]).find(p=>p.port&&p.groups.includes(pair)&&dist(p,a)<160&&dist(p,b)<160);
    if(!p)return null;
    const peace=s.pacts.some(p=>!p.ended&&!p.misunderstood&&((p.ga===a.group&&p.gb===b.group)||(p.gb===a.group&&p.ga===b.group))&&['peace','truce','fundpeace','nofire'].includes(p.kind));
    if(!peace)return null;
    const h=(s.arch?.houses||[]).find(h=>!h.dead&&h.mandate&&sealOf(s,h)&&s.all[h.keeper]&&!s.all[h.keeper].dead&&dist(h,p)<160);
    return h?{p,h,seal:sealOf(s,h)}:null;
  }
  function price(ref,k1,k2){
    const P=ref?.h.mandate.p;
    if(!P)return null;
    const p1=P[k1]??(k1==='f'?1:0),p2=P[k2]??(k2==='f'?1:0);
    return p1>0&&p2>0?p1/p2:null;
  }
  function traded(s,ref,a,b,volume){
    if(!ref)return;
    const S=state(s);S.portTrades++;S.portVolume+=volume;
    for(const x of [a,b])Reify.bump(x,key(ref.seal),.12);
  }
  function gift(s,a,b,n){
    if(!enabled(s)||n<=0)return;
    const S=state(s);S.gifts+=n;
    if(a.group!==b.group)S.giftsAcross+=n;
    // A ajuda entregue perto do patrimônio comum é evidência de que ele sustenta a Base.
    for(const o of S.objects)if(!o.dead&&o.group===a.group&&a.group>=0&&dist(a,o)<180&&dist(b,o)<180){
      Reify.bump(a,key(o),min(.12,.06*n));Reify.bump(b,key(o),min(.12,.06*n));
    }
  }
  function rejected(s,ref){if(ref)state(s).portRejected++}
  function summary(s){
    const S=state(s);return {objetos:S.objects.filter(o=>!o.dead).length,perdas:S.losses,registrosSelados:S.registered,trocasPorto:S.portTrades,volumePorto:S.portVolume,recusasPorto:S.portRejected,presentes:S.gifts,presentesEntreGrupos:S.giftsAcross};
  }
  return {KINDS,options,finish,label:(s,a,t)=>t.kind==='profanesacra'?['Profanando '+names[t.site.type],'attack']:['Preservando '+names[t.type],'build'],minute,register,port,price,traded,gift,rejected,summary,objects:s=>state(s).objects.filter(o=>!o.dead)};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'SacraCirculacao',ordem:221,mod:SacraCirculacao});
