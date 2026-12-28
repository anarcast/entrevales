/* doentes.js — Obrigações em torno de quem adoece, nos dois sentidos. Nenhuma vale de partida: o módulo só dá as ações e as cláusulas
   (a mesma gramática de Conduct: normas e pactos); cada norma nasce se muitos repetem a prática e é vista (Social.record/diffuse).
   Pares proibição ↔ obrigação (Conduct.MIRROR):
     nofeedsick ↔ feedsick      não dar comida a doente ("deixar morrer") ↔ alimentar doente
     notreatsick ↔ treatsick    não tratar doente ↔ tratar doente (ação 'treat' de health.js)
     noshelter ↔ sheltersick    não receber doente no abrigo ↔ abrigar doente
     noexpelsick ↔ expelsick    não expulsar doente ↔ expulsar doente do grupo e do abrigo
     nokillpcd ↔ killpcd        não matar filho com deficiência ↔ matar filho com deficiência (sequela PCD)
   Cada pessoa decide pelo que o ato lhe custa (a própria fome, o contágio, o laço com o outro, a caminhada). A norma, onde houver,
   soma ou desconta pelo ajuste comum das obrigações (Conduct.adjust) e a quebra de proibição é cobrada como qualquer outra.
   Pactos entre duas pessoas: socorro, abrigo e tratamento na doença, e os contrários. cfg.doentes=0 desliga (a medição continua). */
var Doentes = (() => {
  'use strict';
  const {min,max,hypot}=Math,FPM=120;
  // Limiares sobre o nível de enfermidade. SICK é o de 'doente' (Health.LEVE; .1 só enquanto ele não existir); GRAVE, o de quem está debilitado.
  const SICK=Health.LEVE??.1,GRAVE=.35,PCD_MIN=.35;
  const KINDS=new Set(['feedsick','sheltersick','expelsick','killpcd']);
  const on=s=>s.cfg.doentes!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  // Nível de enfermidade, contínuo de 0 a 1 (health.js). 'doente' é nível >= 0,1.
  const sick=a=>Health.sick(a);
  const doente=a=>Health.doente?Health.doente(a):sick(a)>=SICK;
  const contagious=a=>(a.ills?.gripe||0)+.6*(a.ills?.disenteria||0);
  const food=(s,st)=>s.econ.foodOf(st);
  const own=(s,a)=>food(s,a.stock)+food(s,a.cave.stock);
  const residents=(s,c)=>s.agents.filter(b=>b.cave===c);
  const disabledKid=k=>k&&!k.dead&&!k.adult&&(k.pcd||0)>=PCD_MIN;

  // ---------- Gramática ----------
  const PAIRS=[
    ['nofeedsick','feedsick','feedsick','sick','Não dar comida a quem está doente (deixar morrer)','Dar comida a quem está doente e sem o que comer'],
    ['notreatsick','treatsick','treat','sick','Não tratar quem está doente','Tratar quem está doente'],
    ['noshelter','sheltersick','sheltersick','sick','Não receber doentes no próprio abrigo','Abrigar o doente que está sozinho'],
    ['noexpelsick','expelsick','expelsick','sick','Não expulsar doentes','Expulsar os doentes do grupo e do abrigo'],
    ['nokillpcd','killpcd','killpcd','pcdkid','Não matar filhos com deficiência','Matar o filho que ficou com deficiência']
  ];
  const RULE_KEYS=PAIRS.flatMap(p=>[p[0],p[1]]);
  const OPPOSITE={};
  for(const [no,yes,act,tgt,noLabel,yesLabel] of PAIRS){
    OPPOSITE[no]=yes;OPPOSITE[yes]=no;
    for(const [k,verb,label] of [[no,'not',noLabel],[yes,'do',yesLabel]]){
      Conduct.NORMS[k]={label,c:{verb,act,tgt:{type:tgt},cond:{type:'always'}}};
      Social.RULES[k]={label:()=>label};
    }
    Conduct.MIRROR[no]=yes;
  }
  Object.assign(Conduct.ACTS,{feedsick:'dar comida a doentes',sheltersick:'abrigar doentes',expelsick:'expulsar doentes',killpcd:'matar filhos com deficiência'});

  // Alvos desta gramática (gancho em Conduct.matchTarget).
  function target(s,a,t,site){
    if(t.type==='sick')return !!site&&site!==a&&!!site.ills&&doente(site);
    if(t.type==='sickagent')return !!site&&site.id===t.id;
    if(t.type==='pcdkid')return !!site&&!!site.kids&&disabledKid(site);
  }
  // O costume que alguém passa a mostrar: vale o último, então o voto contrário da mesma pessoa sai.
  function stance(s,a,key){
    if(!on(s))return;
    Social.record(s,a,key);
    if(s.conventions[key]?.votes[a.id])delete s.conventions[OPPOSITE[key]]?.votes[a.id];
  }
  const ruled=(s,a,k)=>!!Social.rule(s,k,a);

  // ---------- Opções ----------
  function sickList(s){
    if(s.sickAt!==s.frame){s.sickAt=s.frame;s.sickNow=s.agents.filter(doente)}
    return s.sickNow;
  }
  // Quanto a ligação pesa: sangue, mesma casa, laço, mesmo grupo.
  function bond(a,b){
    if(Life.kin(a,b))return 1;
    let w=a.ties?.get(b.id)||0;
    if(b.cave===a.cave)w=max(w,.8);
    if(a.group>=0&&b.group===a.group)w=max(w,.25*(a.solidarity??.5));
    return min(1,w);
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||a.pregnant||(a.energy??100)<40||sick(a)>=GRAVE)return;
    const u=()=>max(.2,ctx.gain('f',1));
    const offer=(kind,b,t,v,norm)=>{if(v>0||norm)ctx.consider({kind,site:b,t,aim:{x:b.x,y:b.y}},v)};
    for(const b of sickList(s)){
      if(b===a||b.dead)continue;
      const d=hypot(a.x-b.x,a.y-b.y);if(d>300)continue;
      const x=sick(b),w=bond(a,b),cont=contagious(b),fear=1.2-.5*(a.boldness??.5),sol=a.solidarity??.5;
      // Dar comida ao doente que não tem o que comer.
      const has=own(s,b),norm=ruled(s,a,'feedsick')||ruled(s,a,'nofeedsick');
      if((has<1.5||(b.energy<40&&has<2.5))&&own(s,a)>=1&&(w>=.15||norm)){
        const hunger=max(0,1.5-has)/1.5+max(0,50-b.energy)/100;
        const v=u()*(w*(.4+x+hunger)*2-(own(s,a)<3?.8:.25)-.4*cont*fear)-ctx.work(.3)-ctx.travel(b);
        offer('feedsick',b,.3,v,norm&&w>0);
      }
      if(b.cave!==a.cave){
        // Receber em casa o doente que está sozinho: leva o contágio para dentro e divide o espaço.
        const alone=b.adult&&!residents(s,b.cave).some(c=>c!==b&&c.adult);
        const sn=ruled(s,a,'sheltersick')||ruled(s,a,'noshelter');
        if(alone&&x>=GRAVE&&(w>=.3||sn)){
          const v=u()*(w*(.5+2*x)-cont*fear-.15*residents(s,a.cave).length)-ctx.work(.4)-ctx.travel(b);
          offer('sheltersick',b,.4,v,sn&&w>0);
        }
      }
      // Expulsar: só quem divide o grupo ou é dono da casa. O ganho é afastar o contágio e a boca que come do mesmo estoque.
      const mine=a.cave===b.cave&&a.cave.owner===a,group=a.group>=0&&b.group===a.group;
      if(b.adult&&x>=GRAVE&&(mine||group)){
        const near=b.cave===a.cave||d<150,n=residents(s,a.cave).length;
        const scarce=b.cave===a.cave&&food(s,a.cave.stock)<1.5*n?1:0;
        const burden=(near?cont*fear*2:0)+scarce*(.8+x),xn=ruled(s,a,'expelsick')||ruled(s,a,'noexpelsick');
        if((burden>0||xn)&&!(b.expelledAt>s.frame-10*FPM)){
          const v=u()*(burden*2-(Life.kin(a,b)?3:0)-2*min(1,a.ties?.get(b.id)||0)-1.2*sol-.6)-ctx.work(.4)-ctx.travel(b);
          offer('expelsick',b,.4,v,xn);
        }
      }
    }
    // Filho que ficou com deficiência: o peso de criar na fome contra o laço de sangue.
    for(const id of a.kids||[]){
      const k=s.all[id];if(!disabledKid(k)||hypot(a.x-k.x,a.y-k.y)>300)continue;
      const heads=max(1,residents(s,a.cave).length),scarce=max(0,1-own(s,a)/(1.5*heads));
      const kn=ruled(s,a,'killpcd')||ruled(s,a,'nokillpcd');
      const v=u()*(3*scarce+2*k.pcd*scarce-2.5-1.5*(a.solidarity??.5))-ctx.work(.3)-ctx.travel(k);
      offer('killpcd',k,.3,v,kn);
    }
  }

  // ---------- Execução ----------
  function give(s,from,to,x){
    let left=x;
    for(const k of s.econ.FOOD){const d=min(left,from[k]||0);if(d>0){from[k]-=d;to[k]=(to[k]||0)+d;left-=d}if(left<=1e-9)break}
    return x-left;
  }
  function move(s,b,to){
    const old=b.cave;if(old===to)return;
    for(const k of s.agents)if(!k.adult&&k.cave===old&&b.kids?.includes(k.id))k.cave=to;
    b.cave=to;
    const left=s.agents.filter(c=>c.cave===old);
    if(!left.length)old.abandoned=true;else if(old.owner===b)old.owner=left.find(c=>c.adult)||left[0];
  }
  function expel(s,a,b){
    const g=a.group;
    for(const c of s.agents){
      if(c===b||g<0||c.group!==g)continue;
      const w=c.ties?.get(b.id);if(w){c.ties.set(b.id,w*.25);b.ties.set(c.id,(b.ties.get(c.id)||0)*.25)}
    }
    if(g>=0)b.adopt?.delete(g);
    const w=a.ties?.get(b.id);if(w){a.ties.set(b.id,w*.25);b.ties.set(a.id,(b.ties.get(a.id)||0)*.25)}
    if(b.cave===a.cave){
      // Vai para a caverna vazia mais próxima; sem nenhuma, perde o grupo mas não há para onde ir.
      let best=null,bd=1e9;
      for(const c of s.world.caves){if(!c.abandoned||c.status==='hibernating'||c.closed)continue;const d=hypot(c.x-a.cave.x,c.y-a.cave.y);if(d<bd){bd=d;best=c}}
      if(best){best.abandoned=false;best.owner=b;move(s,b,best)}
    }
    b.expelledAt=s.frame;Social.grudge(b,a.id,1.5);
  }
  function finish(s,a,t){
    const b=t.site;
    if(!on(s)||!b||b.dead||hypot(a.x-b.x,a.y-b.y)>80){a.detail='Não encontrou quem procurava.';return 0}
    if(t.kind==='feedsick'){
      let x=give(s,a.stock,b.stock,1);if(x<1)x+=give(s,a.cave.stock,b.stock,1-x);
      if(x<=1e-9){a.detail='Não tinha comida para levar.';return 0}
      b.fedAt=s.frame;Social.tie(b,a,.2);tally(s,'doenteComida',x);tally(s,'doenteRefeicoes');
      a.detail='Levou comida a '+b.name+', que está doente.';
      return x;
    }
    if(t.kind==='sheltersick'){
      if(b.cave===a.cave||residents(s,b.cave).some(c=>c!==b&&c.adult))return 0;
      move(s,b,a.cave);Social.tie(b,a,.4);Social.tie(a,b,.2);tally(s,'doenteAbrigados');
      a.detail='Abrigou '+b.name+', que está doente.';
      s.emit('give',a.id,a.name+' levou '+b.name+', doente, para o próprio abrigo.',1,a.cave.x,a.cave.y);
      return 1;
    }
    if(t.kind==='expelsick'){
      if(!doente(b)||b.expelledAt>s.frame-10*FPM)return 0;
      expel(s,a,b);tally(s,'doenteExpulsos');
      a.detail='Expulsou '+b.name+', que está doente.';
      s.emit('punish',a.id,a.name+' expulsou '+b.name+' por estar doente.',1,b.x,b.y);
      return 1;
    }
    if(t.kind==='killpcd'){
      if(!disabledKid(b))return 0;
      tally(s,'pcdMortos');
      Conduct.witness(s,a,b,'assault',b);
      const other=s.all[b.mother===a.id?b.father:b.mother];if(other&&!other.dead&&other!==a)Social.grudge(other,a.id,2);
      Life.hurt(s,b,1e4,'infanticídio',a);
      a.detail='Matou '+b.name+'.';
      return 1;
    }
    return 0;
  }
  // Depois de qualquer ação (gancho em Conduct.after): o que foi feito vira costume visto.
  function after(s,a,t,got){
    if(!on(s)||!(got>0))return;
    if(t.kind==='treat'){if(t.patient&&t.patient!==a)stance(s,a,'treatsick');return}
    if(KINDS.has(t.kind))stance(s,a,t.kind);
  }
  // Onde vale o "deixar morrer", o socorro comum também passa o doente por cima (gancho em Social.aidRecipient).
  const denied=(s,a,b)=>on(s)&&doente(b)&&ruled(s,a,'nofeedsick');

  // ---------- Pactos ----------
  const chance=(s,a)=>min(.8,.08+sick(a)+.04*Object.keys(a.illSince||{}).length+(a.age>50?.1:0));
  function designs(s,a,b){
    if(!on(s)||!a.adult||!b.adult)return [];
    const felt=x=>sick(x)>0||x.illSince&&Object.keys(x.illSince).length;
    if(!felt(a)&&!felt(b))return [];
    const C=(verb,act,id)=>({verb,act,tgt:{type:'sickagent',id},cond:{type:'ill',who:id},frac:0,res:'all',window:6});
    const both=(kind,verb,act)=>({kind,make:()=>({ta:[C(verb,act,b.id)],tb:[C(verb,act,a.id)]})});
    const out=[both('socorro na doença','do','feedsick'),both('tratamento na doença','do','treat'),
      both('cada um por si na doença','not','feedsick'),both('doente sem tratamento','not','treat')];
    if(a.cave!==b.cave)out.push(both('abrigo na doença','do','sheltersick'),both('portas fechadas na doença','not','sheltersick'));
    return out;
  }
  // [custo para quem se obriga, benefício para o outro] por minuto (gancho em Conduct.value).
  function value(s,actor,partner,c,Va,Vp){
    if(c.tgt?.type!=='sickagent')return;
    const p=chance(s,partner),f=Va.f||.4,fear=1.2-.5*(actor.boldness??.5);
    const catching=.3*contagious(partner)*fear;
    const cost=f*(own(s,actor)<3?1:.4)+(c.act==='treat'?.05:catching+(c.act==='sheltersick'?.15+.2*p*fear:0));
    const gain=(Vp.f||.4)*(own(s,partner)<3?1.6:.6)*(c.act==='feedsick'?1:.8);
    // Recusar não poupa comida (ninguém é obrigado a dar sem pacto nem norma): o que se ganha é só ficar longe do contágio.
    return c.verb==='do'?[p*cost,p*gain]:[-p*catching,-p*gain];
  }
  function describe(s,c){
    if(c.tgt?.type!=='sickagent')return;
    const n=s.all[c.tgt.id]?.name||'?';
    const what={feedsick:'dá comida a ',treat:'trata ',sheltersick:'abriga '}[c.act];
    return (c.verb==='not'?'não ':'')+what+n+' na doença';
  }

  // ---------- Minuto: medição e o que se deixa de fazer ----------
  function minute(s){
    for(const a of s.agents){
      const ill=doente(a),low=a.energy<20;
      tally(s,ill?'minDoente':'minSadio');if(low)tally(s,ill?'minDoenteFome':'minSadioFome');
    }
    if(!on(s))return;
    for(const b of s.agents){
      const x=sick(b),kid=disabledKid(b);
      if(x<GRAVE&&!kid)continue;
      const contag=contagious(b)>.1,hungry=own(s,b)<1&&!(b.fedAt>s.frame-3*FPM),untreated=!(b.lastTreat?.frame>s.frame-3*FPM)&&!b.treat;
      for(const a of s.agents){
        if(a===b||!a.adult||sick(a)>=GRAVE||a.task?.kind==='sleep'||hypot(a.x-b.x,a.y-b.y)>150||bond(a,b)<.2)continue;
        // Teve a ocasião e não agiu: raro por minuto, para que só a repetição faça costume.
        if(x>=GRAVE){
          if(hungry&&own(s,a)>4&&s.rng()<.02)stance(s,a,'nofeedsick');
          if(untreated&&a.cures?.size&&s.rng()<.02)stance(s,a,'notreatsick');
          if(a.cave===b.cave&&contag&&s.rng()<.02)stance(s,a,'noexpelsick');
          if(a.cave!==b.cave&&!residents(s,b.cave).some(c=>c!==b&&c.adult)&&s.rng()<.01)stance(s,a,'noshelter');
        }
        if(kid&&b.kids&&(a.id===b.mother||a.id===b.father)&&own(s,a)<3&&s.rng()<.05)stance(s,a,'nokillpcd');
      }
    }
  }
  function init(s){
    const death=s.onDeath;
    s.onDeath=(a,cause,killer)=>{
      death?.(a,cause,killer);
      const ill=doente(a)||String(cause).startsWith('doença:');
      tally(s,'mortes');if(ill)tally(s,'mortesDoentes');
      if(cause==='fome'){tally(s,'mortesFome');if(ill)tally(s,'mortesFomeDoentes')}
    };
    const text=s.causeText;s.causeText=c=>c==='infanticídio'?'foi morto pelo próprio pai ou mãe':text?.(c);
  }
  const label=(s,a,t)=>{const n=t.site?.name||'alguém';return ({feedsick:['Levando comida a '+n+', doente','give'],sheltersick:['Indo buscar '+n+' para o abrigo','give'],
    expelsick:['Indo expulsar '+n,'raid'],killpcd:['Indo até '+n,'raid']})[t.kind]};
  function summary(s){
    const t=s.tot||{},r=v=>+(v||0).toFixed(2),pacts={};
    for(const p of s.pacts)if(/doença|sem tratamento/.test(p.kind))pacts[p.kind]=(pacts[p.kind]||0)+1;
    return {refeicoes:t.doenteRefeicoes||0,comida:r(t.doenteComida),abrigados:t.doenteAbrigados||0,expulsos:t.doenteExpulsos||0,pcdMortos:t.pcdMortos||0,
      normas:s.rules.filter(x=>RULE_KEYS.includes(x.kind)).map(x=>x.kind),pactos:pacts,
      minDoente:t.minDoente||0,minDoenteFome:t.minDoenteFome||0,minSadio:t.minSadio||0,minSadioFome:t.minSadioFome||0,
      mortes:t.mortes||0,mortesDoentes:t.mortesDoentes||0,mortesFome:t.mortesFome||0,mortesFomeDoentes:t.mortesFomeDoentes||0};
  }
  // Painel da aba de natureza (analysis.js).
  function html(s,safe){
    const m=summary(s),row=(k,v)=>'<tr><td style="text-align:left">'+k+'</td><td><b>'+v+'</b></td></tr>';
    const pc=(a,b)=>b?Math.round(100*a/b)+'%':'—';
    const rules=s.rules.filter(x=>RULE_KEYS.includes(x.kind)).map(x=>row(safe(Social.ruleText(s,x)),'em vigor'));
    const pacts=Object.entries(m.pactos).map(([k,v])=>row('Pactos: '+safe(k),v));
    return '<section class="an-block"><h3>Obrigações com os doentes</h3><table><tbody>'+[
      row('Refeições levadas a doentes',m.refeicoes),row('Doentes recebidos em outro abrigo',m.abrigados),row('Doentes expulsos',m.expulsos),row('Filhos com deficiência mortos',m.pcdMortos),
      ...rules,...pacts,
      row('Tempo doente com muita fome',pc(m.minDoenteFome,m.minDoente)),row('Tempo são com muita fome',pc(m.minSadioFome,m.minSadio)),
      row('Mortes de fome com doença',m.mortesFomeDoentes+' de '+m.mortesFome)
    ].join('')+'</tbody></table><p>Nenhuma regra sobre doentes vale de partida: ajudar ou abandonar só vira norma se muita gente faz e é vista.</p></section>';
  }
  return {KINDS,PAIRS,RULE_KEYS,doente,target,options,finish,after,denied,designs,value,describe,minute,init,label,summary,html,stance};
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Doentes', ordem: 283, mod: Doentes });
