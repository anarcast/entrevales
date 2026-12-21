/* Urbano: limite físico de aglomeração em espaço aberto (SPEC #193 Etapas 1–2).
     contagem   (sempre, só leitura) por célula de 70 px: quantos estão fora de abrigo; s.urban = {cellMax, cellsOver, agentesAcima} e s.tot.urbanOverMin (pessoa-minuto acima do teto);
     teto       cap = 10 + Σ capBonus (praça +10, templo +8, fundo construído +6, casa de comércio +8); abrigo próprio (<30 px do abrigo) não conta;
     custo      (só com cfg.urbanReal=1) acima do teto: engarrafamento (a.wait), cansaço (stamina), disputa (rancor entre vizinhos); sem sorteio de regime.
   cfg.urbanReal=0 (padrão) deixa tudo só como medidor. Não cria prédios: usa os que existem (works.js, fundos). Casa de comércio/consignação fica para depois. */
const Urbano = (() => {
  'use strict';
  const {min,max,floor,hypot}=Math;
  const CELL=70,BONUS={praca:10,templo:8,casacomercio:8};
  const key=(x,y)=>floor(x/CELL)+','+floor(y/CELL);
  function capOf(s,cx,cy,bonus){return 10+(bonus.get(cx+','+cy)||0)}
  function minute(s){
    const cells=new Map(),bonus=new Map();
    for(const w of s.works||[]){const b=BONUS[w.type];if(b&&w.done){const k=key(w.x,w.y);bonus.set(k,(bonus.get(k)||0)+b)}}
    for(const f of s.world.funds||[])if(f.built){const k=key(f.x,f.y);bonus.set(k,(bonus.get(k)||0)+6)}
    for(const a of s.agents){
      if(a.dead||hypot(a.x-a.cave.x,a.y-a.cave.y)<30)continue;
      const k=key(a.x,a.y);let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(a);
    }
    let cellMax=0,over=0,agents=0;
    for(const [k,list] of cells){
      const cap=capOf(s,0,0,{get:()=>bonus.get(k)||0});
      cellMax=max(cellMax,list.length);
      if(list.length<=cap)continue;
      over++;agents+=list.length-cap;
      if(!(s.cfg.urbanReal>0))continue;
      const ex=min(1,(list.length-cap)/cap);
      for(const a of list){
        a.wait=max(a.wait||0,Math.round(20*ex));
        a.stamina=max(0,(a.stamina??100)-6*ex);
      }
      // Disputa: um par ao acaso na célula perde um pouco de laço e ganha rancor.
      if(list.length>=2){const a=list[floor(s.rng()*list.length)],b=list[floor(s.rng()*list.length)];if(a!==b){Social.grudge?.(a,b.id,.1*ex);Social.grudge?.(b,a.id,.1*ex)}}
    }
    // Etapa 1: crença institucional (reify.js, a.instBelief[chave].s): quantos pares agente×instituição passam de 0,55 (tratada como ente real).
    let real=0,pairs=0;for(const a of s.agents){if(a.dead||!a.instBelief)continue;for(const k in a.instBelief){pairs++;if((a.instBelief[k]?.s||0)>=.55)real++}}
    s.urban={cellMax,cellsOver:over,acima:agents,crencaReal:real,crencaPares:pairs};
    const t=s.tot??={};t.urbanOverMin=(t.urbanOverMin||0)+agents;
    if(cellMax>(t.urbanPeak||0))t.urbanPeak=cellMax;
  }
  // Casa de comércio (works.js 'casacomercio'): consignação. Quem passa com sobra (>=3 de um bem) deixa 1 unidade com o guardião (morador mais
  // próximo); quem está sem um bem e tem sobra de outro compra 1 unidade, pagando 1 do bem que sobra ao dono e 1 de comissão ao guardião.
  // Tudo por s.econ.give (conservação preservada); sem preço em moeda, sem sorteio de sucesso além de quem passa por lá.
  function consign(s){
    const G=s.econ.give,KEYS=s.econ.KEYS,t=s.tot??={},FPM=120;
    const PRAZO=10*FPM,MANDATO=40*FPM;
    // Quebra do contrato (SPEC §10.3): o guardião desvia ou não devolve. Reputação junto ao consignante, rancor, contagem que pesa na escolha do próximo guardião.
    // Pacto real (SPEC §10): individual dono↔guardião em s.pacts, na gramática de conduta (do consign / not skim + do audit), auditável por registro.js (p.unrepaired).
    const sig={a:true,b:true,pure:[0],mixed:false,choice:0,utility:[0,0],matrix:[[0,0],[0,0],[0,0],[0,0]]};
    const tmin=s.frame/FPM;
    const pacto=(O,K,e)=>{
      if(!O||O.dead||!K||K.dead||typeof Social==='undefined')return null;
      const cd={verb:'do',act:'consign',tgt:{type:'any'},cond:{type:'always'}},cn={verb:'not',act:'skim',tgt:{type:'any'},cond:{type:'always'}},ca={verb:'do',act:'audit',tgt:{type:'any'},cond:{type:'always'}};
      const p={id:++s.pactSerial,a:O.id,b:K.id,ta:[cd],tb:[cn,ca],kind:'consignacao',sign:sig,game:sig,since:tmin,round:tmin,activeA:false,activeB:false,until:tmin+14,misses:0,frame:s.frame,last:{a:-1e9,b:-1e9},votes:{},imposed:true,exempt:false};
      p.label=O.name+' deixa '+(s.econ.GOODS[e.k]?.name||e.k)+' em consignação com '+K.name+' (não desviar; prestar contas)';
      s.pacts.push(p);e.pact=p;t.consPactos=(t.consPactos||0)+1;
      Social.settleClause?.(p,'a',cd,O.id,true);return p;
    };
    // Resultado da prestação de contas: cumpre (devolveu/vendeu) ou desvia; a quebra fica em p.unrepaired e o pacto vive mais um tempo para a auditoria.
    const fecha=(e,K,ok)=>{const p=e.pact;if(!p||p.ended||typeof Social==='undefined')return;
      if(ok){Social.settleClause?.(p,'b',p.tb[0],K.id,true);Social.settleClause?.(p,'b',p.tb[1],K.id,true);p.until=Math.min(p.until,tmin+.5)}
      else{Social.settleClause?.(p,'b',p.tb[0],K.id,false);p.until=Math.max(p.until,tmin+20);t.consQuebraPacto=(t.consQuebraPacto||0)+1}};
    const quebra=(O,K)=>{t.consBreach=(t.consBreach||0)+1;K.consBreach=(K.consBreach||0)+1;if(O&&!O.dead&&typeof Social!=='undefined'){Social.observe?.(s,O,K.id,false,1);Social.grudge?.(O,K.id,.3)}};
    for(const w of s.works){
      if(w.type!=='casacomercio'||!w.done)continue;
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
          if(velho&&!velho.dead)for(const e of w.cons){if((velho.cave.stock[e.k]||0)>=1){velho.cave.stock[e.k]-=1;K.cave.stock[e.k]=(K.cave.stock[e.k]||0)+1;fecha(e,velho,true);pacto(s.all[e.o],K,e)}}}
        w.keeper=K?K.id:null;w.keeperSince=s.frame;if(!K)continue;
      }
      // Devolução no prazo (prestação de contas): o que não vendeu volta ao dono; se o guardião já gastou, é desvio.
      w.cons=w.cons.filter(e=>{
        e.t0??=s.frame;
        const O=s.all[e.o],ok=O&&!O.dead;
        if(s.frame-e.t0<PRAZO)return true;
        if((K.cave.stock[e.k]||0)>=1){K.cave.stock[e.k]-=1;(ok?O.cave:K.cave).stock[e.k]=((ok?O.cave:K.cave).stock[e.k]||0)+1;t.consReturn=(t.consReturn||0)+1;if(ok&&typeof Social!=='undefined')Social.observe?.(s,O,K.id,true,.6);fecha(e,K,true)}
        else{t.consLost=(t.consLost||0)+1;quebra(O,K);fecha(e,K,false)}
        return false;
      });
      // A mercadoria fica no abrigo do guardião e ele pode comer/usar: o que falta lá dentro do prazo é desvio (quebra), não só perda.
      {const cnt={};w.cons=w.cons.filter(e=>{cnt[e.k]=(cnt[e.k]||0)+1;if(cnt[e.k]<=Math.floor(K.cave.stock[e.k]||0))return true;t.consLost=(t.consLost||0)+1;quebra(s.all[e.o],K);fecha(e,K,false);return false})}
      const near=s.agents.filter(a=>!a.dead&&a.adult&&a!==K&&hypot(a.x-w.x,a.y-w.y)<85);
      for(const a of near){
        const have=k=>(a.stock[k]||0)+(a.cave.stock[k]||0);
        let bought=false;
        for(const e of w.cons){
          if(e.o===a.id||have(e.k)>=.5)continue;
          const g=KEYS.find(k=>k!==e.k&&(a.stock[k]||0)>=3);if(!g)continue;
          const O=s.all[e.o],owner=O&&!O.dead?O:K;
          if((K.cave.stock[e.k]||0)<1)continue;
          K.cave.stock[e.k]-=1;a.stock[e.k]=(a.stock[e.k]||0)+1;G(a,owner.cave,g,1);
          if((a.stock[g]||0)>=3)G(a,K.cave,g,1),t.consFee=(t.consFee||0)+1;
          w.cons.splice(w.cons.indexOf(e),1);t.consSale=(t.consSale||0)+1;fecha(e,K,true);bought=true;break;
        }
        if(bought||w.cons.length>=12)continue;
        const k=KEYS.find(k=>(a.stock[k]||0)>=3&&!s.econ.GOODS?.[k]?.symbolic);
        // Quem já foi lesado por este guardião não deixa mais nada com ele.
        if(k&&s.rng()<.3&&(K.cave.stock[k]!=null)&&!(typeof Social!=='undefined'&&Social.cheater?.(a,K.id))){G(a,K.cave,k,1);const e={o:a.id,k,t0:s.frame};w.cons.push(e);pacto(a,K,e);t.consDep=(t.consDep||0)+1}
      }
    }
  }  const _min=minute;
  return {minute:(s,m)=>{_min(s,m);consign(s)}};
})();