/* Estados: centros de poder que emergem de origens diferentes e se mantêm (ou caem) por serviço e legitimidade.
   Nada nasce pronto. A cada poucos minutos o módulo olha o que já aconteceu e, se uma das condições abaixo se cumprir,
   registra um Estado com origem declarada:
     bandido estacionário   quem saqueia sempre a mesma vizinhança passa a cobrar uma taxa fixa e a proteger quem paga;
     contrato social        onde há muita violência interna e a maioria apoia, as pessoas aceitam um governante comum;
     escribas               um administrador de tabuletas (registro.js) com muitos pactos registrados passa a governar
                            pela informação que só ele tem (a taxa efetiva sobe com a assimetria; se for revelada, cai a legitimidade);
     coalizão               três ou mais grupos vizinhos e ligados por pactos se federam sob um conselho;
     imposição              um grupo que venceu uma guerra e fez o outro se render governa os derrotados;
     indivíduo erguido      uma pessoa a quem muitos grupos deferem vira governante de todos eles.
   O Estado cobra uma parte da comida dos súditos e paga policiais (súditos fortes e leais). Em troca reduz saque e agressão
   contra e entre os súditos (peso nas opções de saque e agressão de quem não é policial), o que é o serviço dele.
   Legitimidade = serviço percebido menos carga. Com legitimidade baixa: rebelião (grupos se separam ou o governante cai).
   Com a tesouraria (a comida do governante) incapaz de pagar os policiais: motim, policiais saqueiam o governante e, se são
   dois ou mais, fundam um grupo novo e um novo bandido estacionário. cfg.estado=0 desliga. Contadores s.tot.est*. */
const Estado = (() => {
  'use strict';
  const {min,max,hypot,floor,abs,sqrt}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const ORIGIN={bandido:'bandido estacionário',contrato:'contrato social',escribas:'Estado de escribas',coalizao:'coalizão de grupos',imposicao:'imposição de um grupo',individuo:'indivíduo erguido por vários grupos',motim:'motim de policiais'};
  const T=s=>s.tot??={};
  const tally=(s,k,n=1)=>{const t=T(s);t[k]=(t[k]||0)+n};
  const G=(s,id)=>id==null||id<0?null:s.groups.find(g=>g.id===id)||null;
  const E=s=>s.est??={states:[],serial:0,raids:[],stats:{}};
  function init(s){E(s);s.states=E(s).states}
  const alive=s=>E(s).states.filter(st=>!st.dead);
  const foodOf=(s,a)=>{let n=0;for(const k of s.econ.FOOD)n+=(a.stock[k]||0)+(a.cave.stock[k]||0);return n};
  function take(s,from,to,amt,unitState=null){
    let left=amt,paid=0;
    for(const k of s.econ.FOOD){if(left<=EPS)break;const x=s.econ.use(from,k,left);to.stock[k]+=x;paid+=x;left-=x;if(x>EPS&&unitState!=null&&typeof UnidadeConta!=='undefined')UnidadeConta.flow(s,'state',unitState,k,x);if(x>EPS&&typeof Regras!=='undefined')Regras.flow?.(from,to,k,x)}
    return paid;
  }
  function subjects(s,st){
    const out=[];
    for(const a of s.agents){
      if(a.dead||a.id===st.ruler)continue;
      if(isSubject(s,st,a))out.push(a);
    }
    return out;
  }
  function isSubject(s,st,a){
    if(a.id===st.ruler)return false;
    if(a.group>=0&&st.groups.has(a.group))return true;
    return a.group<0&&st.region&&dist(a.cave,st.region)<st.region.r;
  }
  const stateOf=(s,a)=>{for(const st of alive(s))if(a.id===st.ruler||isSubject(s,st,a))return st;return null};
  // ---------- Notícias de violência (chamadas por polity.js e conduct.js) ----------
  function note(s,by,victim,kind,loot){
    if(!victim||!by||s.cfg.estado===0)return;
    const e=E(s);
    if(kind==='raid'){e.raids.push({by:by.id,bg:by.group,v:victim.id,x:victim.x,y:victim.y,f:s.frame});if(e.raids.length>200)e.raids.shift()}
    const sv=stateOf(s,victim);
    tally(s,sv?'estVsSubj':'estVsFree');
  }
  // ---------- Criação ----------
  function found(s,origin,ruler,groups,region,tax,legit,extra={}){
    if(!ruler||ruler.dead)return null;
    const e=E(s);
    if(alive(s).some(st=>st.ruler===ruler.id))return null;
    if(alive(s).length>=4)return null;
    const st={id:e.serial++,origin,name:'Estado de '+ruler.name+' ('+ORIGIN[origin]+')',ruler:ruler.id,groups:new Set(groups),region,tax,legit,born:s.frame,
      enforcers:[],short:0,collected:0,paid:0,asym:extra.asym||0,seat:null,exposed:false,...extra};
    st.seat={id:'S'+st.id,uid:'E'+st.id,kind:'seat',x:Math.round(region.x),y:Math.round(region.y)};
    s.register(st.seat);
    e.states.push(st);
    tally(s,'estFormed');tally(s,'estFormed_'+origin);
    s.emit('rule',ruler.id,ruler.name+' passou a governar: '+ORIGIN[origin]+', taxa '+Math.round(tax*100)+'%.',1,region.x,region.y);
    recruit(s,st);
    return st;
  }
  function recruit(s,st){
    const r=s.all[st.ruler];if(!r||r.dead)return;
    const subs=subjects(s,st).filter(a=>a.adult&&Life.canFight(a)&&!a.pregnant);
    const want=max(1,Math.ceil(subs.length/9));
    st.enforcers=st.enforcers.filter(id=>{const a=s.all[id];return a&&!a.dead&&isSubject(s,st,a)});
    if(st.enforcers.length>=want)return;
    subs.sort((x,y)=>(y.strength*(.6+(y.strategy?.loyal??.5)))-(x.strength*(.6+(x.strategy?.loyal??.5))));
    for(const a of subs){
      if(st.enforcers.length>=want)break;
      if(st.enforcers.includes(a.id))continue;
      const accept=.3+.5*(a.strategy?.loyal??.5)+.2*a.boldness;
      if(s.rng()<accept){st.enforcers.push(a.id);a.enforcer=st.id}
    }
  }
  const strengthOf=(s,ids)=>ids.reduce((v,id)=>{const a=s.all[id];return v+(a&&!a.dead?a.strength*(1+.3*s.econ.toolTier(a,'spear')):0)},0);
  const enforcement=(s,st)=>{const n=subjects(s,st).length+1;return clamp(strengthOf(s,st.enforcers)/(.3*n+1.5),0,1.6)};
  // ---------- Detecção ----------
  function detect(s,m){
    const e=E(s);
    if(alive(s).length>=4)return;
    // R2-10 (#535): cada pretendente acumula um índice contínuo por origem; cfg.estadoIndice=0 volta aos limiares simultâneos.
    const old=s.cfg.estadoIndice===0;if(!old)detectIndex(s,m);
    // Bandido estacionário.
    const cut=s.frame-15*FPM,byWho=new Map();
    for(const r of e.raids)if(r.f>=cut){const k=r.by;let o=byWho.get(k);if(!o){o={n:0,v:new Set(),x:0,y:0};byWho.set(k,o)}o.n++;o.v.add(r.v);o.x+=r.x;o.y+=r.y}
    for(const [id,o] of old?byWho:[]){
      const b=s.all[id];if(!b||b.dead||o.n<5||o.v.size<3||stateOf(s,b))continue;
      const region={x:o.x/o.n,y:o.y/o.n,r:380};
      const groups=b.group>=0?[b.group]:[];
      const st=found(s,'bandido',b,[],region,.15+.1*s.rng(),.35,{bandGroup:b.group});
      if(st)break;
    }
    // Contrato social: violência interna alta e maioria que apoia.
    for(const c of old?s.agents:[]){
      if(!c.adult||c.dead||stateOf(s,c)||s.rng()>.04)continue;
      const cl=s.agents.filter(a=>!a.dead&&a.adult&&dist(a.cave,c.cave)<420&&!stateOf(s,a));
      if(cl.length<8)continue;
      const viol=cl.reduce((v,a)=>v+min(2,a.victimized||0)+.5*min(2,a.threat||0),0)/cl.length;
      if(viol<.45)continue;
      let yes=0;for(const a of cl){const u=.4*min(2,a.victimized||0)+.45*(a.cul[4]??.5)+.3*(1-a.boldness)+.25*(a.strategy?.loyal??.5)-.35*(a.strategy?.claim??.5)-.3+(typeof Patrulha!=='undefined'?Patrulha.voteTerm(s,a,.13):0);if(u>0)yes++}
      if(yes<.58*cl.length)continue;
      const ruler=pickRuler(s,cl);if(!ruler)continue;
      const gset=new Set(cl.map(a=>a.group).filter(g=>g>=0));
      const st=found(s,'contrato',ruler,[...gset],{x:c.cave.x,y:c.cave.y,r:420},.1+.06*s.rng(),.8);
      if(st)break;
    }
    // Escribas: administrador com muitos pactos registrados.
    for(const h of old?(s.arch?.houses||[]):[]){
      if(h.dead)continue;
      const share=ProvaEscrita.on(s)?ProvaEscrita.proofShare(s,h):0;
      if(ProvaEscrita.on(s)?!(share>0)||s.rng()>share:h.tablets<10)continue;
      const k=h.keeper!=null?s.all[h.keeper]:null;if(!k||k.dead||stateOf(s,k))continue;
      const sb=escribaSubs(s,h);if(!sb.ok)continue;
      const st=found(s,'escribas',k,s.cfg.escribasSubditos===0?[]:sb.groups,{x:h.x,y:h.y,r:520},.12,.6,{asym:ProvaEscrita.on(s)?share:clamp(h.tablets/30),house:h.id});
      if(st)break;
    }
    // Coalizão: três grupos vizinhos ligados por pactos.
    const free=s.groups.filter(g=>g.members.length>=3&&!alive(s).some(st=>st.groups.has(g.id)));
    if(free.length>=3){
      const cen=g=>{let x=0,y=0,n=0;for(const id of g.members){const a=s.all[id];if(a&&!a.dead){x+=a.cave.x;y+=a.cave.y;n++}}return n?{x:x/n,y:y/n,g}:null};
      const cs=free.map(cen).filter(Boolean);
      for(const c of cs){
        const nb=cs.filter(o=>o.g.id===c.g.id||dist(o,c)<800);
        if(nb.length<3)continue;
        const linked=nb.filter(o=>o.g.id===c.g.id||s.pacts.some(p=>(p.ga===o.g.id&&nb.some(q=>q.g.id===p.gb&&q.g.id!==o.g.id))||(p.gb===o.g.id&&nb.some(q=>q.g.id===p.ga&&q.g.id!==o.g.id))));
        if(linked.length<3)continue;
        // O governante: a pessoa com mais deferência somada nos grupos da coalizão.
        const ruler=pickRuler(s,s.agents.filter(a=>!a.dead&&a.adult&&linked.some(o=>o.g.id===a.group)));
        if(!ruler)continue;
        const x=linked.reduce((v,o)=>v+o.x,0)/linked.length,y=linked.reduce((v,o)=>v+o.y,0)/linked.length;
        const st=found(s,'coalizao',ruler,linked.map(o=>o.g.id),{x,y,r:700},.08+.05*s.rng(),.65);
        if(st)break;
      }
    }
    // Indivíduo erguido: deferência de gente de três ou mais grupos.
    {
      const score=new Map(),groupsOf=new Map();
      for(const a of s.agents){
        if(a.dead||!a.defer||a.group<0)continue;
        for(const d of ['guerra','juizo','partilha'])for(const [j,w] of a.defer[d]){
          if(w<.4)continue;const b=s.all[j];if(!b||b.dead||b.group===a.group)continue;
          score.set(j,(score.get(j)||0)+w);let gs=groupsOf.get(j);if(!gs){gs=new Set();groupsOf.set(j,gs)}gs.add(a.group);
        }
      }
      for(const [j,sc] of old?score:[]){
        const gs=groupsOf.get(j);if(!gs||gs.size<3||sc<6)continue;
        const b=s.all[j];if(!b||b.dead||stateOf(s,b))continue;
        const st=found(s,'individuo',b,[...gs],{x:b.cave.x,y:b.cave.y,r:650},.1,.6);
        if(st)break;
      }
    }
  }
  // ---------- Origens por índice contínuo (R2-10, #535) ----------
  // Cada pretendente (uma pessoa por origem) acumula um índice entre 0 e 1 do que já fez por quem o cerca ou do que já pesa sobre eles:
  //   bandido    vítimas diferentes que ele saqueou e o número de saques;
  //   contrato   violência sentida na vizinhança e a parte que aprova um governante;
  //   escribas   pactos que só a casa de tabuletas dele registra;
  //   indivíduo  deferência recebida de fora do próprio grupo e quantos grupos deferem.
  // A chance de tentar a primeira cobrança cresce com o índice. A cobrança é obedecida com probabilidade crescente no índice; o Estado só é
  // declarado depois de duas cobranças seguidas obedecidas. Cobrança recusada faz o pretendente perder uma. Índice abaixo de .12 apaga o pretendente.
  function aspire(s,key,origin,ruler,idx,build){
    const e=E(s),A=e.asp??=new Map();let p=A.get(key);
    if(origin==='escribas'&&ProvaEscrita.on(s)?idx<=0:idx<.12){A.delete(key);return}
    if(!p){p={origin,ruler:ruler.id,idx,rep:0,tries:0};A.set(key,p)}
    p.idx=idx;p.ruler=ruler.id;
    if(s.rng()>idx*.55)return;
    p.tries++;tally(s,'estCobranca');tally(s,'estCobranca_'+origin);
    const obey=.2+.65*idx*(1-.4*clamp(s.all[ruler.id]?.victimized||0,0,1));
    if(s.rng()<obey){p.rep++;tally(s,'estCobrancaObedecida');tally(s,'estCobrancaObedecida_'+origin)}else p.rep=max(0,p.rep-1);
    if(p.rep>=2){A.delete(key);build()}
  }
  function detectIndex(s,m){
    const e=E(s),seen=new Set();
    // Bandido estacionário.
    const cut=s.frame-15*FPM,byWho=new Map();
    for(const r of e.raids)if(r.f>=cut){let o=byWho.get(r.by);if(!o){o={n:0,v:new Set(),x:0,y:0};byWho.set(r.by,o)}o.n++;o.v.add(r.v);o.x+=r.x;o.y+=r.y}
    for(const [id,o] of byWho){
      const b=s.all[id];if(!b||b.dead||stateOf(s,b)||o.n<2||o.v.size<2)continue;
      const idx=clamp(.5*o.n/5+.5*o.v.size/3),key='bandido:'+id;seen.add(key);
      aspire(s,key,'bandido',b,idx,()=>{if(alive(s).length<4&&!b.dead)found(s,'bandido',b,[],{x:o.x/o.n,y:o.y/o.n,r:380},.15+.1*s.rng(),.35,{bandGroup:b.group})});
    }
    // Contrato social: violência interna e quem aprova, medidos na vizinhança de um candidato a juiz comum (amostra de poucos por chamada).
    const cand=s.agents.filter(a=>a.adult&&!a.dead&&!stateOf(s,a));
    for(let i=0;i<4&&cand.length;i++){
      const c=cand[floor(s.rng()*cand.length)];
      const cl=s.agents.filter(a=>!a.dead&&a.adult&&dist(a.cave,c.cave)<420&&!stateOf(s,a));
      if(cl.length<6)continue;
      const viol=cl.reduce((v,a)=>v+min(2,a.victimized||0)+.5*min(2,a.threat||0),0)/cl.length;
      let yes=0;for(const a of cl){const u=.4*min(2,a.victimized||0)+.45*(a.cul[4]??.5)+.3*(1-a.boldness)+.25*(a.strategy?.loyal??.5)-.35*(a.strategy?.claim??.5)-.3+(typeof Patrulha!=='undefined'?Patrulha.voteTerm(s,a,.13):0);if(u>0)yes++}
      const idx=clamp(viol/.45)*clamp((yes/cl.length-.3)/.3);if(idx<.12)continue;
      const ruler=pickRuler(s,cl);if(!ruler)continue;
      const key='contrato:'+ruler.id;seen.add(key);
      aspire(s,key,'contrato',ruler,idx,()=>{if(alive(s).length<4&&!ruler.dead&&!stateOf(s,ruler))found(s,'contrato',ruler,[...new Set(cl.map(a=>a.group).filter(g=>g>=0))],{x:c.cave.x,y:c.cave.y,r:420},.1+.06*s.rng(),.8)});
    }
    // Escribas: pactos que só a casa de tabuletas prova.
    for(const h of (s.arch?.houses||[])){
      if(h.dead||!ProvaEscrita.on(s)&&h.tablets<3)continue;
      const k=h.keeper!=null?s.all[h.keeper]:null;if(!k||k.dead||stateOf(s,k))continue;
      const idx=ProvaEscrita.on(s)?ProvaEscrita.proofShare(s,h):clamp(h.tablets/12),key='escribas:'+h.id;seen.add(key);
      const sb=escribaSubs(s,h);if(!sb.ok)continue;
      aspire(s,key,'escribas',k,idx,()=>{if(alive(s).length<4&&!k.dead&&!h.dead)found(s,'escribas',k,s.cfg.escribasSubditos===0?[]:sb.groups,{x:h.x,y:h.y,r:520},.12,.6,{asym:ProvaEscrita.on(s)?idx:clamp(h.tablets/30),house:h.id})});
    }
    // Indivíduo: deferência de fora do próprio grupo.
    const score=new Map(),groupsOf=new Map();
    for(const a of s.agents){
      if(a.dead||!a.defer||a.group<0)continue;
      for(const d of ['guerra','juizo','partilha'])for(const [j,w] of a.defer[d]){
        if(w<.3)continue;const b=s.all[j];if(!b||b.dead||b.group===a.group)continue;
        score.set(j,(score.get(j)||0)+w);let gs=groupsOf.get(j);if(!gs){gs=new Set();groupsOf.set(j,gs)}gs.add(a.group);
      }
    }
    for(const [j,sc] of score){
      const gs=groupsOf.get(j),b=s.all[j];if(!gs||gs.size<2||!b||b.dead||stateOf(s,b))continue;
      const idx=clamp(.5*gs.size/3+.5*sc/6),key='individuo:'+j;seen.add(key);
      aspire(s,key,'individuo',b,idx,()=>{if(alive(s).length<4&&!b.dead&&!stateOf(s,b))found(s,'individuo',b,[...gs],{x:b.cave.x,y:b.cave.y,r:650},.1,.6)});
    }
    // Pretendente que sumiu das medidas perde o índice.
    for(const k of [...(e.asp?.keys()||[])])if(!seen.has(k))e.asp.delete(k);
  }
  // Súditos de um Estado de escribas (#597): as partes dos pactos registrados naquela casa. Os grupos delas viram os grupos do Estado; quem não
  // tem grupo e mora na região (raio 520) conta como súdito por vizinhança. Sem ninguém assim, o administrador continua só administrador.
  // cfg.escribasSubditos=0 volta a fundar com lista vazia.
  function escribaSubs(s,h){
    const groups=new Set();let solo=0;
    for(const p of s.pacts||[])if(p.reg?.by===h.id&&(!ProvaEscrita.on(s)||!p.ended))for(const side of ['a','b']){
      const x=Social.repOf(s,p,side);if(!x||x.dead)continue;
      if(x.group>=0)groups.add(x.group);else if(dist(x.cave,h)<520)solo++;
    }
    return {groups:[...groups],ok:s.cfg.escribasSubditos===0||groups.size>0||solo>=2};
  }
  function pickRuler(s,list){
    let best=null,bv=-1;
    for(const a of list){
      if(!a.defer)continue;let v=0;
      for(const b of list){if(b===a)continue;for(const d of ['guerra','juizo','partilha'])v+=b.defer?.[d]?.get(a.id)||0}
      v+=.5*(a.status||0);
      if(v>bv){bv=v;best=a}
    }
    return best||list.reduce((b,a)=>(a.status||0)>(b?.status||0)?a:b,null);
  }
  // Imposição: polity.js chama quando um grupo vence e o outro se rende.
  function imposed(s,winner,loser){
    if(s.cfg.estado===0)return;
    const lead=s.all[winner.leader];if(!lead||lead.dead)return;
    const ex=alive(s).find(st=>st.ruler===lead.id);
    if(ex){ex.groups.add(loser.id);tally(s,'estExpanded');return}
    if(alive(s).some(st=>st.groups.has(winner.id)))return;
    const cx=loser.members.reduce((v,id)=>v+(s.all[id]?.cave.x||0),0)/max(1,loser.members.length),cy=loser.members.reduce((v,id)=>v+(s.all[id]?.cave.y||0),0)/max(1,loser.members.length);
    found(s,'imposicao',lead,[loser.id],{x:cx,y:cy,r:500},.2,.3,{conqueror:winner.id});
  }
  // ---------- Peso sobre as opções de saque e agressão ----------
  function adjust(s,a,o){
    if(!s.est||!s.est.states.length||s.cfg.estado===0)return 0;
    if(o.kind!=='raid'&&o.kind!=='assault')return 0;
    const site=o.site;if(!site)return 0;
    const v=site.kind==='agent'?site:site.kind==='cave'?site.owner:null;
    if(!v||v.dead)return 0;
    const st=stateOf(s,v);if(!st)return 0;
    const enf=enforcement(s,st)*(typeof RelevoPoder!=='undefined'?RelevoPoder.protege(s,st,v):1); // longe por caminho ruim, a proteção chega menos (MV-37)
    // Policial do próprio Estado não ataca os súditos; súdito não ataca súdito; de fora, teme a resposta.
    if(a.enforcer===st.id)return -1.2*(.5+enf);
    if(isSubject(s,st,a)||a.id===st.ruler)return -.7*enf;
    return -.9*enf*(1-.5*(a.boldness>1?1:a.boldness));
  }
  // ---------- Por minuto ----------
  function minute(s,acc){
    if(s.cfg.estado===0)return;
    const m=floor(s.frame/FPM);
    const e=E(s);s.states=e.states;
    e.raids=e.raids.filter(r=>s.frame-r.f<20*FPM);
    for(const st of alive(s)){
      const ru=s.all[st.ruler];
      // Governante morto: sucessão por deferência nos Estados institucionais; o bandido morre com o bandido.
      if(!ru||ru.dead){
        const heir=st.origin==='bandido'?null:pickRuler(s,subjects(s,st).filter(a=>a.adult));
        if(heir){st.ruler=heir.id;st.legit=max(.2,st.legit-.1);tally(s,'estSuccession');s.emit('rule',heir.id,heir.name+' sucedeu no governo.',1,st.seat.x,st.seat.y)}
        else{st.dead=true;tally(s,'estFell');s.objects.delete(st.seat.uid);continue}
      }
      if(typeof Faccoes!=='undefined')Faccoes.state(s,st);
      if(ProvaEscrita.on(s)&&st.origin==='escribas'){const h=s.arch?.houses.find(h=>h.id===st.house&&!h.dead);st.asym=h?ProvaEscrita.proofShare(s,h):0;}
      const subs=subjects(s,st);
      if(!subs.length&&st.origin!=='bandido'){st.dead=true;tally(s,'estFell');continue}
      tally(s,'estExpS',subs.length);
      if(m%2===0){
        const R=s.all[st.ruler];
        // Cobrança: parte do que passa de 4 de comida; a asimetria de informação aumenta o que se tira sem que se perceba.
        const eff=st.tax*(1+st.asym);
        let got=0;
        // Alavanca (SPEC §8): tributação diferenciada. Ninguém define estratos; o que o Estado consegue tirar de cada um depende de
        // quanto ele pode resistir: quem tem mais força que a média dos súditos paga menos, quem tem menos paga mais (média de pesos = 1).
        // O peso sai da força relativa, limitada ao que a coerção disponível (enforcement) permite. A diferença de carga sentida entre
        // o terço mais fraco e o mais forte corrói a legitimidade (st.gap, usado abaixo).
        const ad=subs.filter(a=>a.adult&&foodOf(s,a)>4);
        const mS=ad.reduce((v,a)=>v+a.strength,0)/max(1,ad.length)||1;
        const enf0=enforcement(s,st),spread=.8*(1-.5*enf0);
        const wOf=a=>clamp(1-spread*(a.strength/mS-1),.5,1.6);
        const mW=ad.reduce((v,a)=>v+wOf(a),0)/max(1,ad.length)||1;
        const bur=[],byMuni=new Map(),alcance=typeof Escala!=='undefined'?Escala.info(s,st,subs.length):1;
        for(const a of subs){
          if(!a.adult)continue;
          const f=foodOf(s,a);if(f<=4)continue;
          const w=wOf(a)/mW;
          const due=eff*w*(f-4)*.5*alcance*(typeof RelevoPoder!=='undefined'?RelevoPoder.cobra(s,st,a):1);
          if(typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s))a.unidadeTributo={id:st.id,due,unit:UnidadeConta.quote(s,'state',st.id,due)};
          const marks=ContasRacao.payTax(s,a,'state',st.id,due);
          const x=take(s,a,R,due-marks,st.id);got+=x;a.taxPaid=(a.taxPaid||0)+x+marks;
          if(a.unidadeTributo&&typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s)){a.unidadeTributo.due=max(0,due-x-marks);if(x+marks>EPS)UnidadeConta.agreed(s,a.unidadeTributo.unit,a,R)}
          tally(s,'estDiffTax',abs(x*(1-1/w)));
          bur.push([a.strength,(x+marks)/f]);
          if(a._muni!=null&&x>0)byMuni.set(a._muni,(byMuni.get(a._muni)||0)+x);
          if(x>EPS){Social.observe?.(s,a,R.id,false,.03*eff*10*w)}
        }
        if(bur.length>=6){
          bur.sort((p,q)=>p[0]-q[0]);const k=floor(bur.length/3);
          const mean=l=>l.reduce((v,y)=>v+y[1],0)/max(1,l.length);
          st.gap=max(0,mean(bur.slice(0,k))-mean(bur.slice(-k)));
        }else st.gap=0;
        // Partilha de imposto state↔muni (SPEC §10.2, carta municipal): sem contrato prévio, o governante devolve ao prefeito uma parte do
        // que saiu daquele município, em proporção ao peso dele entre os súditos e à fraqueza do governo (quanto menor a legitimidade, mais
        // o centro precisa comprar a lealdade local). O repasse sai do tesouro do governante para o do prefeito (obras do município).
        // Se o prefeito é o próprio governante, ou o repasse falha por falta de comida do governante, o município "reclama" (muniReclama).
        for(const [mid,paid] of byMuni){
          const mu=(E(s).munis||[]).find(z=>z.id===mid&&!z.dead);const may=mu&&mu.mayor!=null?s.all[mu.mayor]:null;
          if(!may||may.dead||may===R)continue;
          const share0=clamp(mu.people/max(1,subs.length)*(1.3-st.legit),0,.4),carta=cartaOf(s,st,mu),share=carta?carta.share:share0;
          const x=take(s,R,may,paid*share);
          mu.pot=(mu.pot||0)+x;tally(s,'muniRepasse',x);
          const okRep=x>=paid*share*.5;
          if(!okRep){mu.claims=(mu.claims||0)+1;tally(s,'muniReclama')}
          cartaStep(s,st,mu,may,R,okRep,share0,carta);
        }
        st.collected+=got;tally(s,'estTaxUnits',got);
        priceControl(s,st,subs,R);
        // Salários e motim.
        recruit(s,st);
        licenseMinute(s,st,subs,R);creditMinute(s,st,subs,R);
        let short=false;
        for(const id of st.enforcers){
          const a=s.all[id];if(!a||a.dead)continue;
          const wage=.1;
          if(ContasRacao.payWage(s,st,R,a,wage))st.paid+=wage;
          else if(foodOf(s,R)>wage+1){const x=take(s,R,a,wage);st.paid+=x}else short=true;
        }
        st.short=short?st.short+1:max(0,st.short-1);
        // Legitimidade: serviço percebido (proteção) contra carga e (se houver) revelação da assimetria.
        const enf=enforcement(s,st),burden=st.tax*(1+(st.exposed?st.asym:0));
        const service=.55*enf+(st.origin==='contrato'?.1:0);
        st.legit=clamp(.9*st.legit+.1*clamp(.45+service-2.2*burden-(st.gap||0)*1.5+clamp((st.relief||0)*2,0,.1)-(st.asym&&st.exposed?.2:0)));
        if(st.asym>0&&!st.exposed&&s.rng()<.015*st.asym*sqrt(subs.length)){st.exposed=true;st.legit=max(0,st.legit-.2);tally(s,'estExposed');s.emit('rule',R.id,'Descobriu-se que os escribas de '+R.name+' cobram mais do que dizem.',1,st.seat.x,st.seat.y)}
      }
      // Motim: policiais sem salário saqueiam o governante e, em dois ou mais, fundam um grupo novo.
      if(st.short>=3&&st.enforcers.length){
        const R=s.all[st.ruler];
        const mut=st.enforcers.map(id=>s.all[id]).filter(a=>a&&!a.dead&&s.rng()<.6);
        if(mut.length){
          for(const a of mut){const x=take(s,R,a,.3*foodOf(s,R)/max(1,mut.length));a.enforcer=null}
          st.enforcers=st.enforcers.filter(id=>!mut.some(a=>a.id===id));st.short=0;st.legit=max(0,st.legit-.15);
          tally(s,'estMutiny');
          if(mut.length>=2)splinter(s,st,mut);
          else s.emit('attack',mut[0].id,mut[0].name+' amotinou-se e saqueou o governante.',1,mut[0].x,mut[0].y);
        }
      }
      // Rebelião.
      if(m%3===0&&st.legit<.25&&s.rng()<(.25-st.legit)*1.6&&s.frame-st.born>8*FPM){
        const gs=[...st.groups].filter(g=>G(s,g));
        const R=s.all[st.ruler];
        if(gs.length>=2){
          const g=gs[floor(s.rng()*gs.length)];st.groups.delete(g);st.legit=min(.5,st.legit+.15);tally(s,'estSecession');
          s.emit('rule',R.id,(G(s,g)?.name||'Um grupo')+' rompeu com o governo de '+R.name+'.',1,st.seat.x,st.seat.y);
        }else{
          tally(s,'estOverthrown');
          s.emit('rule',R.id,'Rebelião derrubou o governo de '+R.name+'.',1,st.seat.x,st.seat.y);
          for(const a of subs)if(s.rng()<.6)Social.grudge?.(a,R.id,.6);
          st.dead=true;s.objects.delete(st.seat.uid);
        }
      }
    }
    tally(s,'estExpN',max(0,s.agents.length-alive(s).reduce((v,st)=>v+subjects(s,st).length,0)));
    if(m%3===1)detect(s,m);
    if(m%5===2)munis(s);
  }
  // ---------- Preço administrado no perímetro do Estado (SPEC §8; generaliza regras.js adminSales) ----------
  // O governante compra de súdito com fome, em comida do próprio celeiro, os bens que ele tem, a um preço fixado pelo Estado:
  // p = valor do bem / valor da comida, segundo o próprio governante (econ.values), guardado em st.price[bem]. É um PISO: só vale
  // onde o preço de mercado (média dos últimos 30 min, ≥3 trocas) está abaixo dele ou não existe; onde o mercado paga mais, o súdito
  // vende lá e o Estado não compra (nada é imposto ao mercado). O preço é revisto quando o mercado se afasta ≥25% do fixado.
  // Limite: 40% do que o governante tem acima de 4 de comida. O alívio sentido (st.relief, média móvel do pago por súdito) entra
  // na legitimidade; o custo é o estoque de comida do governante, que também paga os policiais. Desliga com cfg.priceCtl=0.
  function priceControl(s,st,subs,R){
    if(s.cfg.priceCtl===0)return;
    const foodKeys=s.econ.FOOD.filter(z=>!s.econ.unit(z));
    const kf=foodKeys.slice().sort((p,q)=>(R.stock[q]+R.cave.stock[q])-(R.stock[p]+R.cave.stock[p]))[0];
    let budget=.4*max(0,foodOf(s,R)-4),paid=0;
    st.price??={};
    if(kf&&budget>.1){
      const mp={};
      for(const k in s.prices||{}){const r=s.prices[k].filter(x=>s.frame-x.frame<30*FPM);if(r.length>=3)mp[k]=r.reduce((v,x)=>v+x.p,0)/r.length}
      const V=s.econ.values(R);
      const hungry=subs.filter(a=>a.adult&&foodOf(s,a)<2.5).sort((a,b)=>foodOf(s,a)-foodOf(s,b));
      for(const h of hungry){
        for(const k of s.econ.KEYS){
          if(budget<=.05)break;
          if(foodKeys.includes(k)||s.econ.unit(k)||!(V[k]>0))continue;
          const q=(h.stock[k]||0);if(q<.3)continue;
          let p=st.price[k];
          if(p==null||(mp[k]!=null&&abs(mp[k]/p-1)>=.25))p=st.price[k]=clamp(mp[k]??V[k]/max(.1,V.f||.6),.2,3);
          if(mp[k]!=null&&mp[k]>=p)continue;
          const take0=min(q,budget/p);if(take0<.05)continue;
          const gave=s.econ.give(h,R,k,take0);
          if(gave>0){const food=s.econ.give(R,h,kf,gave*p);budget-=food;paid+=food;tally(s,'estPrice',food);tally(s,'estPriceUnits',gave)}
        }
      }
    }
    st.relief=.8*(st.relief||0)+.2*paid/max(1,subs.length);
  }
  // ---------- Tarifa de passagem (SPEC §8, port-of-trade) ----------
  // Troca entre um súdito do Estado e alguém de fora, dentro da região do Estado: o súdito paga ao governante uma parte do que recebeu.
  // A taxa não é fixa: cresce com a falta de dinheiro do Estado (salários atrasados, st.short) e com a fraqueza dele (1−legit),
  // porque é aí que o governante aperta o que consegue ver e alcançar; é limitada pelo que a coerção disponível sustenta
  // (enforcement) e por 15% do trocado. O súdito sente a cobrança (Social.observe; custo de ressentimento). Medidas: st.tollPaid e s.tot.estToll.
  // O Estado só vê trocas perto do próprio assento (região). Não há ainda efeito sobre a decisão de trocar (evitar o pedágio).
  // O valor cobrado é em comida, proporcional ao que entrou na troca (got, em unidades do bem), não ao seu valor de troca.
  function toll(s,a,b,got){
    if(s.cfg.estado===0||s.cfg.toll===0||!(got>EPS))return;
    for(const st of alive(s)){
      const sa=a.id===st.ruler||isSubject(s,st,a),sb=b.id===st.ruler||isSubject(s,st,b);
      if(sa===sb)continue;
      const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      if(dist(mid,st.seat)>(st.region?.r||340))continue;
      const payer=sa?a:b,R=s.all[st.ruler];
      if(!R||R.dead||payer===R)continue;
      if(!treatyToll(s,st,sa?b:a,got))return;
      const rate=clamp(.04*st.short+.12*(1-st.legit),0,.15)*clamp(.4+enforcement(s,st),.4,1);
      const x=take(s,payer,R,rate*got);
      if(x>EPS){st.tollPaid=(st.tollPaid||0)+x;tally(s,'estToll',x);Social.observe?.(s,payer,R.id,false,.03*rate*10)}
      return;
    }
  }
  // ---------- Tratado aduaneiro state↔state (SPEC §10.2) ----------
  // Sem regime prévio: cada Estado vê a passagem cobrada de súditos do outro (e o outro, dos seus). Quando a cobrança é recíproca e repetida (3 em cada
  // sentido), os dois passam a se isentar mutuamente: nasce o tratado (s.est.tratados), com os lados descritos por Sides.entity. Cumprir é não cobrar o
  // súdito do outro; um Estado em aperto (short>.5) cobra mesmo assim: isso é falta (Social.settleClause), o outro perde confiança (legit −.01 do
  // infrator) e 3 faltas em aberto rompem o tratado (a contagem recíproca recomeça). treatyToll devolve false quando a passagem está isenta.
  // cfg.tratado=0 desliga.
  function treatyToll(s,st,other,got){
    if(s.cfg.tratado===0)return true;
    const oth=stateOf(s,other);if(!oth||oth===st)return true;
    const e=E(s),F=e.tFlow??={},T=e.tratados??=[],key=Math.min(st.id,oth.id)+'|'+Math.max(st.id,oth.id),side=st.id<oth.id?'a':'b';
    const t=T.find(z=>!z.dead&&z.key===key);
    if(t){
      t.rounds++;
      if(st.short>.5){
        Social.settleClause(t,side,t.cl,st.ruler,false,1);tally(s,'tratadoFalta');st.legit=clamp(st.legit-.01);
        if(t.misses>=3){t.dead=true;F[key]={a:0,b:0};tally(s,'tratadoRompido')}
        return true;
      }
      Social.settleClause(t,side,t.cl,st.ruler,true,1);tally(s,'tratadoIsento');
      return false;
    }
    const f=F[key]??={a:0,b:0};f[side]++;
    if(f.a>=3&&f.b>=3){
      e.tratadoSerial??=0;const A=st.id<oth.id?st:oth,B=A===st?oth:st;
      T.push({id:e.tratadoSerial++,kind:'tratado',key,a:A.ruler,b:B.ruler,ga:null,gb:null,states:[A.id,B.id],since:s.frame,rounds:0,misses:0,dead:false,cl:{verb:'not',act:'toll'}});
      tally(s,'tratadoFirmado');
      s.emit('build',st.ruler,'Dois Estados vizinhos deixaram de cobrar passagem dos súditos um do outro.',1,st.seat.x,st.seat.y);
    }
    return true;
  }
  // ---------- Licença de oficina e crédito direcionado (SPEC §8) ----------
  // LICENÇA. Oficinas de ferreiro (ferraria.js) dentro da região do Estado, de súditos, rendem ao dono taxas (m.fees). A cada cobrança
  // o governante recolhe parte do que entrou desde a última (m.licFees0): taxa = clamp(.08+.3(1−legit)+.04·short, 0, .4), paga em
  // comida pelo dono; quem paga fica licenciado (m.licensed). BARREIRA (permit): quem quer abrir outra oficina na região paga
  // ao governante o preço de entrada = 10 min da renda média por min das oficinas licenciadas (teto 6 de comida), e, se não puder
  // pagar, a obra é barrada. Assim a renda de monopólio de quem já está licenciado aparece sem regime pré-fixado: onde a oficina
  // rende pouco a barreira é nula, e sem Estado ou sem oficina licenciada ninguém é barrado. cfg.licenca=0 desliga.
  const smithiesIn=(s,st)=>(s.fer?.list||[]).filter(m=>!m.dead&&dist(m,st.seat)<=(st.region?.r||340));
  function licenseMinute(s,st,subs,R){
    if(s.cfg.licenca===0)return;
    const rate=clamp(.08+.3*(1-st.legit)+.04*st.short,0,.4)*clamp(.4+enforcement(s,st),.4,1);
    for(const m of smithiesIn(s,st)){
      const o=s.all[m.owner];if(!o||o.dead||o===R||!(o.id===st.ruler||isSubject(s,st,o)))continue;
      const news=(m.fees||0)-(m.licFees0||0);m.licFees0=m.fees||0;
      if(news<=EPS)continue;
      const x=take(s,o,R,rate*news);
      if(x>EPS){m.licensed=s.frame;m.licPaid=(m.licPaid||0)+x;tally(s,'estLicencaRecolhida',x);st.licIncome=(st.licIncome||0)+x}
      const dt=max(1,(s.frame-(m.born||0))/FPM);m.licRate=(m.fees||0)/dt;
    }
  }
  function permit(s,a,site,what){
    if(s.cfg.estado===0||s.cfg.licenca===0)return true;
    for(const st of alive(s)){
      if(dist(site,st.seat)>(st.region?.r||340))continue;
      if(!(a.id===st.ruler||isSubject(s,st,a)))continue;
      const lic=smithiesIn(s,st).filter(m=>m.licensed&&(m.licRate||0)>0);
      if(!lic.length)return true;
      const R=s.all[st.ruler];if(!R||R.dead||a===R)return true;
      const price=clamp(10*lic.reduce((v,m)=>v+m.licRate,0)/lic.length,0,6);
      if(price<.1)return true;
      const x=take(s,a,R,price);
      if(x+EPS<price){if(x>EPS)take(s,R,a,x);tally(s,'estLicencaNegada');return false}
      tally(s,'estLicencaVendida');tally(s,'estLicencaRecolhida',x);st.licIncome=(st.licIncome||0)+x;
      return true;
    }
    return true;
  }
  // CRÉDITO. O governante empresta comida, com seu celeiro, a súdito com fome que tem como produzir (terra reivindicada ou oficina):
  // até 2 de comida, a no máximo 25% do que o governante tem acima de 4. Juro = clamp(.05+.2(1−legit), .05, .25). O devedor
  // paga sozinho quando passa de 4 de comida (metade do excedente); depois de 6 cobranças sem pagar e ainda com fome a dívida é
  // perdoada (perda do Estado) e conta como ressentimento. Medidas: s.tot.estCredito*, st.credit. cfg.credito=0 desliga.
  function creditMinute(s,st,subs,R){
    if(s.cfg.credito===0)return;
    st.credit??=new Map();
    const interest=clamp(.05+.2*(1-st.legit),.05,.25);
    let budget=.25*max(0,foodOf(s,R)-4);
    const owns=a=>(a.claims?.size||0)>0||(s.fer?.list||[]).some(m=>!m.dead&&m.owner===a.id);
    for(const a of subs){
      if(!a.adult||a===R)continue;
      const c=st.credit.get(a.id);const f=foodOf(s,a);
      if(c){
        if(f>4){const x=take(s,a,R,min(c.owed,.5*(f-4)));c.owed-=x;tally(s,'estCreditoPago',x);c.late=0;if(c.owed<=.05)st.credit.delete(a.id)}
        else if(++c.late>=6&&f<2.5){tally(s,'estCreditoPerdoado',c.owed);Social.observe?.(s,a,R.id,false,.02*c.owed);st.credit.delete(a.id)}
        continue;
      }
      if(f<2.5&&budget>.2&&owns(a)){
        const amt=min(2,budget);const got=take(s,R,a,amt);
        if(got>EPS){budget-=got;st.credit.set(a.id,{owed:got*(1+interest),late:0});tally(s,'estCreditoDado',got)}
      }
    }
  }
  // ---------- Carta municipal (SPEC §10.2, state↔muni) ----------
  // O contrato nasce da prática: depois de 3 repasses seguidos cumpridos ao mesmo município, a média da fração praticada é registrada como carta
  // entre o Estado e o município (lados descritos por Sides.entity; assina quem ocupa o cargo agora, não a pessoa). Daí em diante o repasse segue
  // a fração da carta, não mais a fórmula do dia. Cada repasse é obrigação do Estado (Social.settleClause): falhar acumula falta, o prefeito ganha
  // rancor e o governante perde legitimidade; 3 faltas em aberto rompem a carta e o município passa a reclamar como autônomo (mu.autonomo).
  // Cumprir quita falta. Não entra em s.pacts (esses movem bens por conta própria); fica em s.est.cartas. cfg.carta=0 desliga.
  function cartaOf(s,st,mu){return s.cfg.carta===0?null:(E(s).cartas||[]).find(c=>!c.dead&&c.state===st.id&&c.muni===mu.id)||null}
  function cartaStep(s,st,mu,may,R,ok,share0,carta){
    if(s.cfg.carta===0)return;
    if(carta){
      carta.a=R.id;carta.b=may.id;carta.rounds++;
      Social.settleClause(carta,'a',carta.ta[0],R.id,ok,1);
      if(ok)carta.cumpridas++;
      else{tally(s,'cartaFalta');Social.grudge(may,R.id,.3);Social.observe(s,may,R.id,false,1);st.legit=clamp(st.legit-.01)}
      if(carta.misses>=3){carta.dead=true;mu.autonomo=true;tally(s,'cartaRompida');s.emit('destroy',R.id,'A carta do município '+(mu.id+1)+' foi rompida: o repasse falhou.',0,mu.x,mu.y)}
      return;
    }
    if(!ok){mu.cSeq=0;mu.cSum=0;return}
    mu.cSeq=(mu.cSeq||0)+1;mu.cSum=(mu.cSum||0)+share0;
    if(mu.cSeq>=3){
      const e=E(s),L=e.cartas??=[];e.cartaSerial??=0;
      const share=mu.cSum/mu.cSeq;
      L.push({id:e.cartaSerial++,kind:'carta',state:st.id,muni:mu.id,a:R.id,b:may.id,ga:null,gb:null,share,since:s.frame,rounds:0,cumpridas:0,misses:0,dead:false,
        ta:[{verb:'give',res:'food',frac:share,carta:true}],tb:[]});
      mu.cSeq=0;mu.cSum=0;mu.autonomo=false;tally(s,'cartaFirmada');
      s.emit('build',R.id,'O governante e o prefeito do município '+(mu.id+1)+' firmaram uma carta: repasse de '+(100*share).toFixed(0)+'% do que sai de lá.',1,mu.x,mu.y);
    }
  }
  // ---------- Municípios, prefeitos e subgrupos (SPEC #193 Etapa 4) ----------
  // Nada é atribuído: uma aldeia (6 ou mais moradas juntas, polity.settleMinute) vira município; o prefeito é o morador que mais
  // recebe deferência (a.defer) dos outros moradores, e só se se destaca da mediana; a equipe são os que mais recebem depois dele e
  // têm laço com ele. Prefeito e equipe planejam o município (planejamento.js). Cada pessoa pode ter até 2 subgrupos além do grupo
  // principal, os de maior coesão: clã (parentes vivos), guilda (saber de ofício guardado em segredo) e o próprio município.
  function munis(s){
    const e=E(s),M=e.munis??=[];e.muniSerial??=0;
    const sets=(s.pol?.settlements||[]).filter(x=>x.n>=6);
    const alive0=new Set();
    for(const a of s.agents){a.mayorOf=null;a.deputyOf=null;a._muni=null}
    for(const st of sets){
      const people=s.agents.filter(a=>a.adult&&!a.dead&&st.caves.includes(a.cave));
      if(people.length<4)continue;
      let mu=M.find(x=>!x.dead&&!alive0.has(x)&&dist(x,st)<240);
      if(!mu){mu={id:e.muniSerial++,x:st.x,y:st.y,born:s.frame,mayor:null,team:[],group:-1,n:0,mayors:0};M.push(mu);tally(s,'muniBorn')}
      alive0.add(mu);mu.x=st.x;mu.y=st.y;mu.n=st.n;mu.people=people.length;mu.kind=st.kind;
      const recv=new Map();
      for(const a of people){let r=0;for(const b of people){if(b===a||!b.defer)continue;for(const d in b.defer)r+=b.defer[d].get?.(a.id)||0}recv.set(a.id,r)}
      const rank=people.slice().sort((p,q)=>recv.get(q.id)-recv.get(p.id));
      const med=rank.map(a=>recv.get(a.id)).sort((p,q)=>p-q)[floor(rank.length/2)]||0;
      const top=rank[0],tr=recv.get(top.id);
      const prev=mu.mayor;
      mu.mayor=tr>=.2&&tr>=1.5*med?top.id:null;
      if(mu.mayor!==prev&&mu.mayor!=null){mu.mayors++;tally(s,'muniMayor');s.emit('rule',top.id,top.name+' passou a ser o prefeito d'+(st.kind==='vila'?'a vila':'a aldeia')+' ('+people.length+' moradores).',1,mu.x,mu.y)}
      const mayor=mu.mayor!=null?s.all[mu.mayor]:null;
      mu.team=mayor?rank.filter(a=>a!==mayor&&recv.get(a.id)>=.1&&(mayor.ties.get(a.id)||0)>.3).slice(0,2).map(a=>a.id):[];
      const gc=new Map();for(const a of people)if(a.group>=0)gc.set(a.group,(gc.get(a.group)||0)+1);
      const g=[...gc.entries()].sort((p,q)=>q[1]-p[1])[0];mu.group=g&&g[1]>=people.length*.5?g[0]:-1;
      if(mayor){mayor.mayorOf=mu.id}
      for(const id of mu.team){const a=s.all[id];if(a)a.deputyOf=mu.id}
      for(const a of people)a._muni=mu.id;
    }
    for(const mu of M)if(!mu.dead&&!alive0.has(mu)){mu.dead=true;tally(s,'muniFell')}
    // Subgrupos: candidatos com a coesão de cada um (laço médio com os outros do conjunto), os 2 mais coesos.
    const cand=new Map();
    const add=(a,k,id,coh)=>{let L=cand.get(a);if(!L){L=[];cand.set(a,L)}L.push({k,id,coh})};
    const adults=s.agents.filter(a=>a.adult&&!a.dead);
    for(const a of adults){
      const kin=adults.filter(b=>b!==a&&Life.kin(a,b));
      if(kin.length>=2){const id=Math.min(a.id,...kin.map(b=>b.id));add(a,'cla',id,kin.reduce((v,b)=>v+(a.ties.get(b.id)||0),0)/kin.length+.3)}
    }
    for(const r of s.tech?.recipes||[]){
      const hs=adults.filter(a=>a.secret?.has(r.id));if(hs.length<2)continue;
      for(const a of hs){const others=hs.filter(b=>b!==a);add(a,'guilda',r.id,others.reduce((v,b)=>v+(a.ties.get(b.id)||0),0)/others.length+.2)}
    }
    for(const a of adults)if(a._muni!=null&&alive0.size){const mu=M.find(x=>x.id===a._muni&&!x.dead);if(mu)add(a,'muni',mu.id,min(1,mu.people/20)*.5)}
    for(const a of adults)a.subgroups=(cand.get(a)||[]).sort((p,q)=>q.coh-p.coh).slice(0,2).map(({k,id})=>({k,id}));
  }
  // Fragmentação por motim: os amotinados formam um grupo próprio e um bandido estacionário.
  function splinter(s,st,mut){
    const lead=mut.reduce((b,a)=>a.strength>b.strength?a:b,mut[0]);
    const id=s.groupSerial++;
    const old=G(s,lead.group);
    const name='Amotinados de '+lead.name;
    const g={id,name,members:mut.map(a=>a.id),leader:lead.id,born:s.frame,cul:(old?.cul||lead.cul).slice()};
    s.groups.push(g);s.groupNames[id]=name;
    for(const a of mut){const og=G(s,a.group);if(og)og.members=og.members.filter(x=>x!==a.id);a.group=id;a.ident=.6;}
    tally(s,'estSplit');
    s.emit('rule',lead.id,mut.length+' policiais se amotinaram e fundaram '+name+'.',1,lead.x,lead.y);
    found(s,'motim',lead,[],{x:lead.cave.x,y:lead.cave.y,r:340},.18,.3,{bandGroup:id});
  }
  // Policiais patrulham o assento do Estado.
  function options(s,a,ctx){
    if(s.cfg.estado===0||a.enforcer==null)return;
    const st=alive(s).find(x=>x.id===a.enforcer);
    if(!st){a.enforcer=null;return}
    const h=min(a.capacity*.4,.35);
    ctx.consider({kind:'guard',site:st.seat,h,t:h},.25+.4*st.legit+.3*(a.strategy?.loyal??.5)-st.short*.1-ctx.work(h)-.5*ctx.travel(st.seat));
  }
  function summary(s){
    const t=T(s),st=alive(s);
    const rate=(a,b)=>+(a/max(1,b)*1000).toFixed(2);
    return {vivos:st.length,formados:t.estFormed||0,origens:Object.keys(ORIGIN).map(k=>k+':'+(t['estFormed_'+k]||0)).filter(x=>!x.endsWith(':0')).join(' ')||'-',
      estados:st.map(x=>x.origin+' L'+x.legit.toFixed(2)+' t'+x.tax.toFixed(2)+' pol'+x.enforcers.length+' g'+x.groups.size).join(' | '),
      precoAdministrado:{comidaPaga:+(t.estPrice||0).toFixed(2),unidades:+(t.estPriceUnits||0).toFixed(2)},
      municipios:(E(s).munis||[]).filter(x=>!x.dead).length,cartas:{firmadas:t.cartaFirmada||0,vivas:(E(s).cartas||[]).filter(c=>!c.dead).length,faltas:t.cartaFalta||0,rompidas:t.cartaRompida||0,autonomos:(E(s).munis||[]).filter(x=>!x.dead&&x.autonomo).length},prefeitos:(E(s).munis||[]).filter(x=>!x.dead&&x.mayor!=null).length,imposto:+(t.estTaxUnits||0).toFixed(1),tarifaPassagem:+(t.estToll||0).toFixed(2),repasseMunicipal:+(t.muniRepasse||0).toFixed(1),reclamacoesMunicipais:t.muniReclama||0,desvioDiferenciado:+(t.estDiffTax||0).toFixed(2),lacunaDeCarga:st.map(x=>(x.gap||0).toFixed(3)).join('/')||'-',motins:t.estMutiny||0,cisoes:t.estSplit||0,rebelioes:(t.estSecession||0)+(t.estOverthrown||0),
      licenca:{recolhida:+(t.estLicencaRecolhida||0).toFixed(2),vendidas:t.estLicencaVendida||0,negadas:t.estLicencaNegada||0},
      credito:{dado:+(t.estCreditoDado||0).toFixed(2),pago:+(t.estCreditoPago||0).toFixed(2),perdoado:+(t.estCreditoPerdoado||0).toFixed(2)},
      tratados:{firmados:t.tratadoFirmado||0,vivos:(E(s).tratados||[]).filter(z=>!z.dead).length,isentas:+(t.tratadoIsento||0),faltas:t.tratadoFalta||0,rompidos:t.tratadoRompido||0},
      violenciaPor1000minPessoa:{subditos:rate(t.estVsSubj||0,t.estExpS||0),livres:rate(t.estVsFree||0,t.estExpN||0)}};
  }
  return {ORIGIN,init,note,imposed,adjust,options,minute,summary,alive,stateOf,munis,toll,permit};
})();
