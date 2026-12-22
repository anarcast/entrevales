/* Exércitos: quando um grupo está em guerra, parte dos seus combatentes se alista, reúne-se, marcha unida contra o outro grupo
   e se dispersa quando a guerra acaba, a moral cai ou o pouco que se podia ganhar acabou. Nada é fixo:
     alistamento   cada combatente decide (ousadia, solidariedade, deferência ao comandante, rancor, filhos pequenos, fome);
                   o grupo decide mobilizar conforme o modo de governo em "guerra" (Polity.tally). Policiais de um Estado se alistam por ofício;
     comando       quem recebe deferência em guerra (ou, sem isso, o voluntário mais forte); se morre, passa ao mais forte;
     reunião       ponto de encontro no centro dos voluntários; marcha até a vizinhança do outro grupo;
     força         soldados juntos lutam melhor (bônus por aliados perto e por comandante presente), peso em saques e agressões contra o inimigo;
     moral         sobe com saque e comida; cai com mortes, fome e tempo; abaixo de um limite há deserção (e má fama);
     saque         parte do que se toma vai ao comandante, que reparte com as famílias dos mortos.
   cfg.exercito=0 desliga. Contadores s.tot.arm*. */
const Exercito = (() => {
  'use strict';
  const {min,max,hypot,floor,sqrt}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const KINDS=new Set(['muster','march']);
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const S=s=>s.armies??={list:[],serial:0};
  const G=(s,id)=>id==null||id<0?null:s.groups.find(g=>g.id===id)||null;
  const live=(s,id)=>{const a=s.all[id];return a&&!a.dead?a:null};
  const armyOf=(s,a)=>a.army!=null?S(s).list.find(x=>x.id===a.army&&!x.over)||null:null;
  const foodOf=(s,a)=>{let n=0;for(const k of s.econ.FOOD)n+=(a.stock[k]||0)+(a.cave.stock[k]||0);return n};
  function init(s){S(s)}

  function centroid(list,f){let x=0,y=0,n=0;for(const a of list){const p=f?f(a):a;x+=p.x;y+=p.y;n++}return n?{x:x/n,y:y/n}:null}
  // Quem se alista: uma decisão por pessoa, a partir do que ela tem a ganhar e a perder.
  function volunteer(s,a,g,w,cmd){
    if(!a.adult||a.dead||a.pregnant||!Life.canFight(a)||a.energy<35)return false;
    if(typeof Estado!=='undefined'&&Estado.stateOf?.(s,a)?.enforcers?.includes(a.id))return s.rng()<.9;
    let kids=0;for(const id of a.kids||[]){const k=s.all[id];if(k&&!k.dead&&!k.adult)kids++}
    const feud=(s.feuds?.get(Social.key2(w.a,w.b))||0)/3;
    const defer=cmd&&a.defer?min(1.5,a.defer.guerra?.get(cmd)||0):0;
    const u=.1+.55*(a.boldness-.5)+.4*a.solidarity+.3*defer+.45*feud+.25*(a.strategy?.loyal??.5)-.3*min(2,kids)-.4*(foodOf(s,a)<2?1:0)-.15;
    return u>0;
  }
  function mobilize(s,w,side){
    const gid=side==='a'?w.a:w.b,foeId=side==='a'?w.b:w.a;
    const g=G(s,gid),foe=G(s,foeId);if(!g||!foe)return;
    if(S(s).list.some(x=>!x.over&&x.g===gid&&x.foe===foeId))return;
    if(S(s).list.some(x=>!x.over&&x.g===gid&&s.frame-x.endAt<0))return;
    const gov=g.gov?.guerra,cmd0=gov?.holders?.[0];
    const pool=g.members.map(id=>live(s,id)).filter(Boolean);
    const vols=pool.filter(a=>volunteer(s,a,g,w,cmd0));
    if(vols.length<2)return;
    // O grupo aprova segundo o próprio modo de decidir sobre guerra.
    const ballots=new Map();for(const a of pool)ballots.set(a.id,vols.includes(a));
    const v=typeof Polity!=='undefined'?Polity.tally(s,g,'guerra',vols.length,pool.filter(a=>a.adult).length,ballots):{ok:true,mode:'assembleia'};
    if(!v.ok&&vols.length<4)return;
    const cmd=(cmd0&&vols.find(a=>a.id===cmd0))||vols.reduce((b,a)=>(a.defer?.guerra?.size?1:0)+a.strength>(b.defer?.guerra?.size?1:0)+b.strength?a:b,vols[0]);
    const foeCaves=foe.members.map(id=>live(s,id)).filter(Boolean);
    if(!foeCaves.length)return;
    const rally=centroid(vols,a=>a.cave);
    const target=foeCaves.reduce((b,a)=>dist(a.cave,rally)<dist(b.cave,rally)?a:b,foeCaves[0]).cave;
    const army={id:S(s).serial++,g:gid,foe:foeId,war:w,cmd:cmd.id,men:new Set(vols.map(a=>a.id)),rally:{x:rally.x,y:rally.y,kind:'spot'},target:{x:target.x,y:target.y,kind:'spot'},
      born:s.frame,phase:'muster',morale:.8,lost:0,loot:0,over:false,endAt:0,reached:0,n0:vols.length,mode:v.mode};
    S(s).list.push(army);
    for(const a of vols)a.army=army.id;
    tally(s,'armFormed');tally(s,'armMen',vols.length);
    s.emit('rule',cmd.id,g.name+' se alistou para a guerra contra '+foe.name+': '+vols.length+' combatentes sob '+cmd.name+'.',1,rally.x,rally.y);
  }
  function disband(s,army,why){
    army.over=true;army.endAt=s.frame+4*FPM;
    for(const id of army.men){const a=s.all[id];if(a&&a.army===army.id){a.army=null;if(!a.dead)a.exp.raid=(a.exp.raid||0)+.6}}
    tally(s,'armEnded');tally(s,'armEnd_'+why);
    const c=live(s,army.cmd);
    // O comandante reparte o saque guardado com as famílias de quem morreu.
    if(c&&army.loot>0&&army.lost>0){
      const fam=[];for(const id of army.dead||[]){const d=s.all[id];if(d)for(const k of d.kids||[]){const kk=live(s,k);if(kk)fam.push(kk)}}
      let left=min(army.loot*.5,foodOf(s,c)-1);
      for(const k of fam){if(left<=EPS)break;const x=min(left,.6);const paid=s.econ.use(c,'f',x);k.stock.f+=paid;left-=paid;tally(s,'armWidowAid',paid)}
    }
    if(s.frame-army.born>2*FPM)s.emit('rule',army.cmd,'O exército de '+(G(s,army.g)?.name||'um grupo')+' se dispersou ('+why+', '+army.lost+' mortos).',1,army.target.x,army.target.y);
  }
  function minute(s,acc){
    if(s.cfg.exercito===0||!s.pol)return;
    const m=floor(s.frame/FPM);
    for(const w of s.pol.wars){if(w.over)continue;if(m>=3){mobilize(s,w,'a');mobilize(s,w,'b')}}
    for(const army of S(s).list){
      if(army.over)continue;
      const w=army.war;
      if(w.over||!G(s,army.g)||!G(s,army.foe)){disband(s,army,w.over?'fim da guerra':'dissolução');continue}
      army.dead??=[];
      // Mortes e comando.
      for(const id of [...army.men]){const a=s.all[id];if(!a||a.dead){army.men.delete(id);army.lost++;army.dead.push(id);army.morale=clamp(army.morale-.07);tally(s,'armDead')}else if(a.group!==army.g){army.men.delete(id);a.army=null}}
      if(army.men.size<2){disband(s,army,'sem homens');continue}
      let cmd=live(s,army.cmd);if(!cmd||!army.men.has(cmd.id)){cmd=[...army.men].map(id=>s.all[id]).reduce((b,a)=>a.strength>b.strength?a:b);army.cmd=cmd.id;tally(s,'armSuccession')}
      const men=[...army.men].map(id=>s.all[id]);
      const near=men.filter(a=>dist(a,army.phase==='muster'?army.rally:army.target)<160).length;
      const energy=men.reduce((v,a)=>v+a.energy,0)/men.length;
      const age=(s.frame-army.born)/FPM;
      // Moral: comida e descanso sustentam; mortes e tempo corroem; o saque anima.
      army.morale=clamp(army.morale+.03*(energy/100-.45)-.008*age/6+(army.loot>army.lastLoot?.03:0));army.lastLoot=army.loot;
      if(army.phase==='muster'&&(near>=.6*men.length||age>1.5)){army.phase='march';tally(s,'armMarch')}
      if(army.phase==='march'&&army.reached<=0&&near>=.5*men.length)army.reached=1;
      tally(s,'armMen_min',men.length);
      // Deserção.
      if(army.morale<.4)for(const a of men){if(a.id===army.cmd)continue;if(s.rng()<.25*(1-.6*(a.strategy?.loyal??.5))){army.men.delete(a.id);a.army=null;tally(s,'armDeserted');if(typeof Mobilizacao!=='undefined')Mobilizacao.deserted(s,a,army,cmd);Social.observe?.(s,a,cmd.id,false,.1)}}
      if(army.morale<.2||age>(typeof Racao!=='undefined'?Racao.campaignLimit(s,men):10)){disband(s,army,army.morale<.2?'moral baixa':'campanha longa')}
    }
    S(s).list=S(s).list.filter(x=>!x.over||s.frame-x.endAt<20*FPM);
  }
  // ---------- Opções ----------
  function options(s,a,ctx){
    if(s.cfg.exercito===0||a.army==null)return;
    const army=armyOf(s,a);if(!army){a.army=null;return}
    const age=(s.frame-army.born)/FPM;
    const drive=1.7+.5*army.morale+.3*a.solidarity+.25*(a.boldness-.5);
    if(army.phase==='muster'){
      if(dist(a,army.rally)>70)ctx.consider({kind:'muster',site:army.rally,t:.3},drive-ctx.travel(army.rally)*.5);
    }else if(dist(a,army.target)>130){
      ctx.consider({kind:'march',site:army.target,t:.4},drive-.5*ctx.travel(army.target)*.5);
    }
  }
  function finish(s,a,t){
    const army=armyOf(s,a);if(!army)return 0;
    if(t.kind==='muster'){a.detail='Reuniu-se com os outros combatentes.';return dist(a,army.rally)<100?1:0}
    a.detail='Marchou contra '+(G(s,army.foe)?.name||'o inimigo')+'.';tally(s,'armMarchSteps');return dist(a,army.target)<180?1:.5;
  }
  function label(s,a,t){return t.kind==='muster'?['Reunindo o exército','guard']:['Marchando com o exército','guard']}
  // Peso nas opções de saque e agressão contra o inimigo.
  function adjust(s,a,o){
    if(s.cfg.exercito===0||a.army==null)return 0;
    if(o.kind!=='raid'&&o.kind!=='assault'&&(s.cfg.fireTactics===0||!['burn','extinguish'].includes(o.kind)))return 0;
    const army=armyOf(s,a);if(!army||army.phase!=='march')return 0;
    const site=o.site;
    if(o.kind==='burn')return o.motive==='attack'&&s.all[o.enemy]?.group===army.foe ? .8+.3*army.morale : 0;
    if(o.kind==='extinguish')return s.agents.some(b=>!b.dead&&b.group===army.g&&dist(b.cave,site)<180) ? .6 : 0;
    const v=site?.kind==='agent'?site:site?.kind==='cave'?site.owner:null;
    if(!v||v.group!==army.foe)return -.3;
    return 1.9+.6*army.morale;
  }
  // Soldados juntos lutam melhor: aliados perto e o comandante presente.
  function power(s,a){
    if(s.cfg.exercito===0||a.army==null)return 1;
    const army=armyOf(s,a);if(!army)return 1;
    let n=0;for(const id of army.men){if(id===a.id)continue;const b=s.all[id];if(b&&!b.dead&&dist(a,b)<120)n++}
    const c=army.cmd!=null?s.all[army.cmd]:null;
    return 1+.09*min(6,n)+(c&&!c.dead&&c.id!==a.id&&dist(a,c)<160?.12:0)+.15*(army.morale-.5);
  }
  // Parte do saque vai ao comandante.
  function loot(s,a,x){
    if(s.cfg.exercito===0||a.army==null||!(x>EPS))return;
    const army=armyOf(s,a);if(!army)return;
    army.loot+=x;tally(s,'armLoot',x);
    const c=live(s,army.cmd);if(!c||c===a)return;
    const paid=s.econ.use(a,'f',min(.2*x,a.stock.f||0));c.stock.f+=paid;tally(s,'armTribute',paid);
  }
  // Um grupo com exército em campanha e moral alta tem mais vontade de continuar a guerra; sem exército não há esse empurrão.
  function resolve(s,gid){
    if(s.cfg.exercito===0)return 0;
    const army=S(s).list.find(x=>!x.over&&x.g===gid);if(!army)return 0;
    return (army.phase==='march'?.6:.4)*army.morale+(army.loot>0?.25:0);
  }
  function summary(s){
    const t=s.tot||{},act=S(s).list.filter(x=>!x.over);
    const ends=Object.keys(t).filter(k=>k.startsWith('armEnd_')).map(k=>k.slice(7)+':'+t[k]).join(' ')||'-';
    return {formados:t.armFormed||0,ativos:act.length,homens:t.armMen||0,marchas:t.armMarch||0,mortos:t.armDead||0,desertores:t.armDeserted||0,saque:+(t.armLoot||0).toFixed(1),tributo:+(t.armTribute||0).toFixed(2),
      ajudaViuvas:+(t.armWidowAid||0).toFixed(2),fins:ends,passos:t.armMarchSteps||0};
  }
  return {KINDS,init,options,finish,label,minute,adjust,power,loot,resolve,summary,armyOf};
})();
