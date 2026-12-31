/* Capacidade fisica urbana: todos os agentes presentes contam. Obras concluidas
   ampliam a capacidade da celula onde foram construidas. urbanReal=0 desliga
   o bloqueio e os efeitos fisicos, mantendo os indicadores. */
const Urbano = (() => {
  'use strict';
  const {min,max,floor,hypot}=Math;
  const CELL=70,BASE=10,BONUS={praca:10,templo:8,casacomercio:8,feira:10,
    ferrariaColetiva:4,arquivoColetivo:3};
  const key=(x,y)=>floor(x/CELL)+','+floor(y/CELL);
  const spaces=new WeakMap();
  function snapshot(s){
    const cached=spaces.get(s);if(cached?.frame===s.frame)return cached;
    const cells=new Map(),bonus=new Map();
    const add=(o,n)=>{const k=key(o.x,o.y);bonus.set(k,(bonus.get(k)||0)+n)};
    for(const c of s.world.caves||[])if(!c.camp)add(c,2+min(2,floor((c.level||0)/3)));
    for(const w of s.works||[])if(w.done){
      const b=BONUS[w.type]||Works.DESIGNS[w.type]?.capBonus||0;
      if(b)add(w,max(0,floor(b*(w.q??1))));
    }
    for(const f of s.world.funds||[])if(f.built)add(f,6);
    for(const a of s.agents){
      if(a.dead)continue;
      const k=key(a.x,a.y);let c=cells.get(k);if(!c)cells.set(k,c=new Set());c.add(a);
    }
    const space={frame:s.frame,cells,bonus};spaces.set(s,space);return space;
  }
  const cap=(space,k)=>BASE+(space.bonus.get(k)||0);
  function capacity(s,p){return cap(snapshot(s),key(p.x,p.y))}
  function crowd(s,p){const space=snapshot(s),k=key(p.x,p.y);return (space.cells.get(k)?.size||0)/cap(space,k)}
  function canEnter(s,a,p){
    if(s.cfg.urbanReal===0)return true;
    if(key(a.x,a.y)===key(p.x,p.y))return true;
    const space=snapshot(s),k=key(p.x,p.y);
    return (space.cells.get(k)?.size||0)<cap(space,k);
  }
  // Chamado antes de alterar as coordenadas: atualiza a ocupacao dentro do mesmo frame.
  function move(s,a,p){
    if(s.cfg.urbanReal===0)return true;
    if(!canEnter(s,a,p)){
      const t=s.tot??={};t.urbanBlocked=(t.urbanBlocked||0)+1;return false;
    }
    const from=key(a.x,a.y),to=key(p.x,p.y);if(from===to)return true;
    const space=snapshot(s);space.cells.get(from)?.delete(a);
    let c=space.cells.get(to);if(!c)space.cells.set(to,c=new Set());c.add(a);
    return true;
  }
  function recovery(s,a){return s.cfg.urbanReal===0?1:1/(1+.55*max(0,crowd(s,a)-1))}
  function minute(s){
    spaces.delete(s);
    const space=snapshot(s);
    let cellMax=0,over=0,agents=0,peak=0;
    for(const [k,members] of space.cells){
      const list=[...members].filter(a=>!a.dead),limit=cap(space,k);
      cellMax=max(cellMax,list.length);peak=max(peak,list.length/limit);
      if(list.length<=limit)continue;
      over++;agents+=list.length-limit;
      if(s.cfg.urbanReal===0)continue;
      const ex=min(1,(list.length-limit)/limit);
      const ill=list.filter(a=>a.ills?.gripe).length;
      for(const a of list){
        a.stamina=max(0,(a.stamina??100)-2*ex);
        if(ill&&typeof Health!=='undefined')Health.expose(s,a,'gripe',.02*ex*ill/list.length);
      }
      if(list.length>=2){const a=list[floor(s.rng()*list.length)],b=list[floor(s.rng()*list.length)];if(a!==b){Social.grudge?.(a,b.id,.1*ex);Social.grudge?.(b,a.id,.1*ex)}}
    }
    // Etapa 1: crença institucional (reify.js, a.instBelief[chave].s): quantos pares agente×instituição passam de 0,55 (tratada como ente real).
    let real=0,pairs=0;for(const a of s.agents){if(a.dead||!a.instBelief)continue;for(const k in a.instBelief){pairs++;if((a.instBelief[k]?.s||0)>=.55)real++}}
    s.urban={cellMax,cellsOver:over,acima:agents,crencaReal:real,crencaPares:pairs};
    const t=s.tot??={};if(s.cfg.urbanReal!==0){s.lotMax=peak;t.lotMin=(t.lotMin||0)+over}
    t.urbanOverMin=(t.urbanOverMin||0)+agents;
    if(cellMax>(t.urbanPeak||0))t.urbanPeak=cellMax;
  }
  // Casa de comércio (works.js 'casacomercio'): consignação. Quem passa com sobra (>=3 de um bem) deixa 1 unidade com o guardião (morador mais
  // próximo); quem está sem um bem e tem sobra de outro compra 1 unidade, pagando 1 do bem que sobra ao dono e 1 de comissão ao guardião.
  // Tudo por s.econ.give (conservação preservada); sem preço em moeda, sem sorteio de sucesso além de quem passa por lá.
  // No modo de pilhas fisicas, as mercadorias ficam na casa de comercio.
  // Uma venda cria credito em bem fisico, retirado quando o consignante volta.
  function physicalConsign(s,w,K,t){
    const E=s.econ,B=w.consStock??=E.bag(),now=s.frame,near=s.agents.filter(a=>!a.dead&&a.adult&&hypot(a.x-w.x,a.y-w.y)<65);
    if(!near.includes(K)){t.consFechada=(t.consFechada||0)+1;return}
    const records=w.cons.filter(e=>e.q>0);
    for(const e of records)if(s.all[e.o]?.dead)e.o=K.id;
    // Distribui perda de armazenagem entre as entregas do mesmo bem.
    for(const k of E.KEYS){
      const list=records.filter(e=>e.k===k),total=list.reduce((n,e)=>n+e.q,0);
      if(total<=0)continue;
      let remaining=B[k]||0;
      for(const e of list){const q=E.whole(k,min(e.q,E.unit(k)?remaining:e.q*min(1,(B[k]||0)/total)));remaining-=q;e.q=q}
    }
    w.cons=records.filter(e=>e.q>1e-8);
    for(const a of near){
      for(const e of w.cons){
        if(e.o!==a.id||!e.credit&&now-e.t0<10*120)continue;
        const q=E.whole(e.k,min(e.q,CavernaUso.handRoom(s,a,e.k)));
        if(q<=0)continue;
        const x=E.draw(B,e.k,q);a.stock[e.k]+=x;e.q-=x;t.consReturn=(t.consReturn||0)+x;
      }
      if(a===K)continue;
      if(E.load(B)>18)continue;
      let bought=false;
      for(const e of w.cons){
        if(e.o===a.id||e.credit||e.q<=0||now-e.t0>=10*120||CavernaUso.available(a,e.k)>=.5)continue;
        const g=E.KEYS.find(k=>k!==e.k&&(a.stock[k]||0)>=3);
        if(!g)continue;
        const q=E.whole(e.k,min(1,e.q,CavernaUso.handRoom(s,a,e.k)));
        if(q<=0||E.load(B)>18)continue;
        const pay=E.unit(g)?1:q;
        const x=E.draw(B,e.k,q);a.stock[e.k]+=x;e.q-=x;
        a.stock[g]-=pay;B[g]+=pay;
        const owner=s.all[e.o];w.cons.push({o:owner&&!owner.dead?owner.id:K.id,k:g,q:pay,credit:true,t0:now});
        if(CavernaUso.handRoom(s,K,g)>=pay){a.stock[g]-=pay;K.stock[g]+=pay;t.consFee=(t.consFee||0)+pay}
        t.consSale=(t.consSale||0)+x;bought=true;break;
      }
      w.cons=w.cons.filter(e=>e.q>1e-8);
      if(bought||w.cons.length>=12||E.load(B)>=18)continue;
      const k=E.KEYS.find(k=>(a.stock[k]||0)>=3&&!E.GOODS[k]?.symbolic);
      if(k&&s.rng()<.3&&!(Social.cheater?.(a,K.id))){
        const q=E.draw(a.stock,k,1);B[k]+=q;w.cons.push({o:a.id,k,q,t0:now});t.consDep=(t.consDep||0)+q;
      }
    }
    w.cons=w.cons.filter(e=>e.q>1e-8);
  }
  function consign(s){
    const G=s.econ.give,KEYS=s.econ.KEYS,t=s.tot??={},FPM=120;
    const PRAZO=10*FPM,MANDATO=40*FPM;
    // Quebra do contrato (SPEC §10.3): o guardião desvia ou não devolve. Reputação junto ao consignante, rancor, contagem que pesa na escolha do próximo guardião.
    const quebra=(O,K)=>{t.consBreach=(t.consBreach||0)+1;K.consBreach=(K.consBreach||0)+1;if(O&&!O.dead&&typeof Social!=='undefined'){Social.observe?.(s,O,K.id,false,1);Social.grudge?.(O,K.id,.3)}};
    for(const w of s.works){
      if(w.type!=='casacomercio'||!w.done||w.dead)continue;
      w.cons??=[];
      let K=w.keeper!=null?s.all[w.keeper]:null;
      // Cargo com mandato: guardião dura 40 min (rodízio) e é revogado ao passar de 1 quebra; o sucessor é o vizinho com menos quebras, depois o mais perto.
      const vencido=K&&(s.frame-(w.keeperSince||0)>MANDATO||(K.consBreach||0)>=2);
      if(!K||K.dead||vencido||hypot(K.cave.x-w.x,K.cave.y-w.y)>160){
        const velho=K;K=null;let best=1e9;
        for(const a of s.agents){if(a.dead||!a.adult||a===velho)continue;const d=hypot(a.cave.x-w.x,a.cave.y-w.y);if(d>160)continue;const sc=1000*(a.consBreach||0)+d;if(sc<best){best=sc;K=a}}
        if(!K&&velho&&!velho.dead&&hypot(velho.cave.x-w.x,velho.cave.y-w.y)<=160)K=velho;
        if(K&&K!==velho){t.consRevezamento=(t.consRevezamento||0)+1;
          // Troca de guardião: o que estava consignado passa ao abrigo do novo (ou volta ao dono se o velho já não pode).
          if(!CavernaUso.on(s)&&velho&&!velho.dead)for(const e of w.cons){if((velho.cave.stock[e.k]||0)>=1){velho.cave.stock[e.k]-=1;K.cave.stock[e.k]=(K.cave.stock[e.k]||0)+1}}}
        w.keeper=K?K.id:null;w.keeperSince=s.frame;if(!K)continue;
      }
      if(CavernaUso.on(s)){physicalConsign(s,w,K,t);continue}
      // Devolução no prazo (prestação de contas): o que não vendeu volta ao dono; se o guardião já gastou, é desvio.
      w.cons=w.cons.filter(e=>{
        e.t0??=s.frame;
        const O=s.all[e.o],ok=O&&!O.dead;
        if(s.frame-e.t0<PRAZO)return true;
        if((K.cave.stock[e.k]||0)>=1){K.cave.stock[e.k]-=1;(ok?O.cave:K.cave).stock[e.k]=((ok?O.cave:K.cave).stock[e.k]||0)+1;t.consReturn=(t.consReturn||0)+1;if(ok&&typeof Social!=='undefined')Social.observe?.(s,O,K.id,true,.6)}
        else{t.consLost=(t.consLost||0)+1;quebra(O,K)}
        return false;
      });
      // A mercadoria fica no abrigo do guardião e ele pode comer/usar: o que falta lá dentro do prazo é desvio (quebra), não só perda.
      {const cnt={};w.cons=w.cons.filter(e=>{cnt[e.k]=(cnt[e.k]||0)+1;if(cnt[e.k]<=Math.floor(K.cave.stock[e.k]||0))return true;t.consLost=(t.consLost||0)+1;quebra(s.all[e.o],K);return false})}
      // Sem guardião no posto (turno cumprido há <1,5 min ou ele a <85 px) a casa não atende: ninguém deposita nem compra.
      const aberto=s.cfg.dutyPost===0||(w.onDuty&&s.frame-w.onDuty.frame<1.5*FPM)||hypot(K.x-w.x,K.y-w.y)<85;
      if(!aberto){t.consFechada=(t.consFechada||0)+1;continue}
      const near=s.agents.filter(a=>!a.dead&&a.adult&&a!==K&&hypot(a.x-w.x,a.y-w.y)<85);
      for(const a of near){
        const have=k=>CavernaUso.available(a,k);
        let bought=false;
        for(const e of w.cons){
          if(e.o===a.id||have(e.k)>=.5)continue;
          const g=KEYS.find(k=>k!==e.k&&(a.stock[k]||0)>=3);if(!g)continue;
          const O=s.all[e.o],owner=O&&!O.dead?O:K;
          if((K.cave.stock[e.k]||0)<1)continue;
          K.cave.stock[e.k]-=1;a.stock[e.k]=(a.stock[e.k]||0)+1;G(a,owner.cave,g,1);
          if((a.stock[g]||0)>=3)G(a,K.cave,g,1),t.consFee=(t.consFee||0)+1;
          w.cons.splice(w.cons.indexOf(e),1);t.consSale=(t.consSale||0)+1;bought=true;break;
        }
        if(bought||w.cons.length>=12)continue;
        const k=KEYS.find(k=>(a.stock[k]||0)>=3&&!s.econ.GOODS?.[k]?.symbolic);
        // Quem já foi lesado por este guardião não deixa mais nada com ele.
        if(k&&s.rng()<.3*(typeof Postos!=='undefined'&&Postos.on(s,w)?1.7:1)&&(K.cave.stock[k]!=null)&&!(typeof Social!=='undefined'&&Social.cheater?.(a,K.id))){G(a,K.cave,k,1);w.cons.push({o:a.id,k,t0:s.frame});t.consDep=(t.consDep||0)+1}
      }
    }
  }  // ---------- Postos fixos com turno (SPEC §15.3, dutyPost) ----------
  // Um posto é um ponto onde alguém precisa ESTAR para a função existir. Hoje: o guardião da casa de comércio (sem ele ali, ninguém deposita nem compra).
  // O turno é uma tarefa 'duty' que o agente escolhe como qualquer outra: vale a comissão esperada (mercadoria à espera e fregueses por perto) menos trabalho e viagem,
  // e só de dia. Cada turno cumprido marca o posto como atendido por 1,5 min; o horário vago é custo real, medido em s.tot.dutyVago.
  const KINDS=new Set(['duty']);
  const posto=(s,w)=>w.onDuty&&s.frame-w.onDuty.frame<1.5*120;
  function options(s,a,ctx){
    if(!a.adult||Life.isNight(s)||s.cfg.dutyPost===0)return;
    for(const w of s.works){
      if(w.type!=='casacomercio'||!w.done||w.keeper!==a.id)continue;
      const d=s.world.reach?s.world.reach(a,w):hypot(a.x-w.x,a.y-w.y);if(d>900)continue;
      const fila=w.cons?.length||0,gente=s.agents.reduce((n,b)=>n+(!b.dead&&b!==a&&b.adult&&hypot(b.x-w.x,b.y-w.y)<260?1:0),0);
      // Escala: o que vale uma tarefa típica de quem decide (vAvg, em torno de 3-4). Casa sem mercadoria nem gente rende pouco (.35·vAvg); cheia, mais que a média (até 1,25·vAvg).
      const act=min(1,.22*fila+.07*gente+(posto(s,w)?0:.12)+.15*(a.cul?.[5]||0));
      const v=(a.vAvg??1)*(.35+.9*act)-ctx.work(.5)*.6-ctx.travel(w);
      ctx.consider({kind:'duty',site:w,post:w,t:.5},v);
    }
  }
  const label=(s,a,t)=>['De turno na casa de comércio','work'];
  function finish(s,a,t){
    const w=t.post;if(!w||!w.done||hypot(a.x-w.x,a.y-w.y)>90||w.keeper!==a.id)return 0;
    w.onDuty={id:a.id,frame:s.frame};
    const T=s.tot??={};T.dutyMin=(T.dutyMin||0)+.5;T.dutyTurnos=(T.dutyTurnos||0)+1;
    a.detail='Cumpriu um turno na casa de comércio.';return .5;
  }
  const _min=minute;
  // Coabitação com aluguel ou guarda (SPEC §24.1, #86): quem ainda dorme num pouso precário (a.cave.camp) pode pernoitar na caverna construída
  // (nível ≥1) de outro adulto a menos de 480 px, se couber (1+nível hóspedes) e o dono aceitar (laço/confiança ≥ .15, parente ou do mesmo grupo).
  // Contrapartida a cada noite, escolhida por quem tem: aluguel de .3 de grão, lenha ou comida entregue ao estoque da caverna; sem nada disso,
  // um turno de guarda na entrada (a caverna fica "guardada" até a manhã e o dono ganha laço com o hóspede). cfg.lodging=0 desliga.
  function lodge(s,a){
    if(s.cfg.lodging===0||!a.adult||!a.cave?.camp)return null;
    const rent=['g','w','f'].find(k=>(a.stock[k]||0)>=.3);
    let best=null,bv=-1e9;
    for(const c of s.world.caves||[]){
      const o=c.owner;if(!o||o===a||o.dead||c.abandoned||c.status==='hibernating'||(c.level||0)<1||!o.adult)continue;
      const d=Math.hypot(a.x-c.x,a.y-c.y);if(d>480)continue;
      const g=(c.guests??=new Map());for(const [id,f] of g)if(s.frame-f>3*120*24)g.delete(id);
      if(!g.has(a.id)&&(g.size>=1+c.level||!canEnter(s,a,c)||!CavernaUso.canSleep(s,a,c)))continue;
      const ok=Life.kin(a,o)||(a.group>=0&&a.group===o.group)||Social.rel(o,a.id)>=.15||(a.ties.get(o.id)||0)>.2;
      if(!ok)continue;
      const v=.1*c.level-d/1500+(rent?0:-.05);
      if(v>bv){bv=v;best=c}
    }
    if(best){a.lodge={cave:best,mode:rent?'rent':'guard',k:rent||null};best.guests.set(a.id,s.frame)}
    return best;
  }
  // Ao amanhecer de quem dormiu no pouso alheio: paga o aluguel ou cumpre a guarda.
  function lodged(s,a,cave){
    const L=a.lodge;if(!L||L.cave!==cave)return;
    const o=cave.owner,T=s.tot??={};
    if(L.mode==='rent'&&(a.stock[L.k]||0)>=.3&&(!CavernaUso.on(s)||CavernaUso.inside(a,cave)&&CavernaUso.room(s,cave)>=.3)){a.stock[L.k]-=.3;cave.stock[L.k]=(cave.stock[L.k]||0)+.3;s.acc.flows.rent+=.3;T.lodgingRent=(T.lodgingRent||0)+.3;if(typeof Pouso!=='undefined')Pouso.pagou(s,a,cave)}
    else{cave.guardedUntil=s.frame+8*120;T.lodgingGuard=(T.lodgingGuard||0)+1;if(o&&!o.dead)Social.tie?.(o,a,.04)}
    T.lodgingNights=(T.lodgingNights||0)+1;if(typeof Migrante!=='undefined')Migrante.hosted(s,a,o);a.lodge=null;
  }
  return {capacity,crowd,canEnter,move,recovery,lodge,lodged,minute:(s,m)=>{
      _min(s,m);
      // Posto vago de dia com mercadoria à espera: tempo em que a casa não atende (custo de não ter quem fique).
      if(!Life.isNight(s))for(const w of s.works)if(w.type==='casacomercio'&&w.done&&w.cons?.length&&!posto(s,w)){const T=s.tot??={};T.dutyVago=(T.dutyVago||0)+1}
      consign(s);
    },options,label,finish,KINDS};
})();