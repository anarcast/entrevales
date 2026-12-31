/* Livro de danos e propensão a propor regra (SPEC Reforma 2, R2-2 / M1 de Ostrom; Issue #527). Parte 2: o maior dano vira proposta de regra (M2).
   Livro: s.danos = [{ato, f (frame), vitima, grupo, valor}] dos saques, agressões e queimadas com vítima, pelos últimos 10 min.
   propensao(s, grupo, ato): 0 a 1 pelos seis fatores de Ostrom, com pesos decrescentes (parcela atingida, dispersão das perdas, horizonte,
   fiscalização barata, laço médio, grupo pequeno). A cada 3 min soma em s.tot.danoGrupos / danoPropensao o maior dano de cada grupo.
   PROPOSTA (M2): a cada 3 min, para cada grupo, o maior dano gera uma proposta com a chance dada pela propensão (M1). Os adultos votam entre PROIBIR o ato,
   OBRIGAR O REPARO ou não fazer nada; vence quem tiver mais da metade. A regra é do grupo (composta, lida por conduct.js) e cai depois de 20 min sem esse dano.
   Faltam os remédios cobrar pelo uso e permitir sob condição (verbo may). cfg.livroDanos=0 desliga tudo; cfg.danoRegra=0 só a proposta. */
const Danos=(()=>{
  'use strict';
  const {min,max,hypot}=Math;
  const clamp=x=>max(0,min(1,x));
  const ACTS=new Set(['raid','assault','burn']);
  const JANELA=10, PASSO=3, CADUCA=20;
  const on=s=>s.cfg.livroDanos!==0;
  const FPM=120; // quadros por minuto, como nos outros módulos
  function victimOf(t){
    const o=t.site;if(!o)return null;
    return o.kind==='agent'?o:o.owner||null;
  }
  function note(s,ato,vitima,valor,autor){
    if(!on(s)||!vitima||vitima.dead)return;
    (s.danos??=[]).push({ato,f:s.frame,vitima:vitima.id,grupo:vitima.group??-1,valor,autor:autor?.id??-1});
  }
  function after(s,a,t,got){
    if(!ACTS.has(t.kind))return;
    const v=victimOf(t);
    if(v&&v!==a)note(s,t.kind,v,max(got||0,t.kind==='raid'?0:1),a);
    // Árvore queimada não tem dono: perde quem mora perto.
    if(!v&&t.kind==='burn'&&t.site)for(const b of s.agents)if(b!==a&&b.adult&&b.cave&&hypot(b.cave.x-t.site.x,b.cave.y-t.site.y)<220)note(s,'burn',b,1,a);
  }
  // Perda de cada membro com este ato, na janela.
  function losses(s,members,ato){
    const m=new Map(members.map(x=>[x.id,0]));
    for(const d of s.danos||[])if(d.ato===ato&&m.has(d.vitima))m.set(d.vitima,m.get(d.vitima)+d.valor);
    return [...m.values()];
  }
  function gini(xs){
    const v=xs.slice().sort((a,b)=>a-b),total=v.reduce((a,b)=>a+b,0);if(!total)return 0;
    let t=0;v.forEach((x,i)=>t+=(2*i+1-v.length)*x);return t/(v.length*total);
  }
  function propensao(s,members,ato){
    const n=members.length;if(n<2)return 0;
    const l=losses(s,members,ato),atingidos=l.filter(x=>x>0).length;
    if(!atingidos)return 0;
    const parcela=atingidos/n, igual=clamp(1-gini(l));
    const horizonte=members.reduce((v,a)=>v+clamp((70-(a.age??30))/50),0)/n;
    const cx=members.reduce((v,a)=>v+a.x,0)/n, cy=members.reduce((v,a)=>v+a.y,0)/n;
    const perto=members.filter(a=>hypot(a.x-cx,a.y-cy)<220).length/n;
    let laco=0,pares=0;
    for(const a of members)for(const b of members)if(a!==b){laco+=clamp(a.ties?.get(b.id)||0);pares++}
    const pequeno=clamp(1-(n-4)/30);
    // Sem dano repartido não há juízo comum: a parcela multiplica o resto.
    return clamp((.3+.7*parcela)*(.3*parcela+.22*igual+.17*horizonte+.13*perto+.11*(laco/pares)+.07*pequeno));
  }
  const NOME={raid:'saquear',assault:'agredir',burn:'atear fogo',agua:'sujar a água de quem mora rio abaixo',encosta:'desmatar encosta',descuido:'usar obra comum sem cuidar dela'};
  const TEXTO={agua:{proibir:'Cavar fossa em vez de sujar o rio',reparar:'Reparar quem recebeu água suja'},encosta:{proibir:'Não desmatar encosta',reparar:'Reparar quem perdeu com a encosta que desceu'},descuido:{proibir:'Cuidar das obras de que se serve',reparar:'Reparar quem cuidou da obra sozinho'}}; // danos do lugar (MV-38 e MV-39)
  // Quando o ato proibido fica liberado: saque a quem passa fome, agressão a quem foi atacado. Fogo não tem exceção.
  const EXCECAO={raid:{cond:{type:'need'},texto:'salvo quem passa fome'},assault:{cond:{type:'attacked',of:'self'},texto:'salvo quem foi atacado'}};
  function clauseFor(remedio,ato,dentro){
    if(TEXTO[ato]){if(remedio==='reparar')return {verb:'do',act:'compensate',tgt:{type:'any'},cond:{type:'always'},window:6};return ato==='encosta'?{verb:'not',act:'clear',tgt:{type:'any'},cond:{type:'always'},window:6}:{verb:'do',act:ato==='agua'?'fossa':'cuidarObra',tgt:{type:'any'},cond:{type:'always'},window:6}}
    if(remedio==='proibir'||remedio==='condicao')return {verb:'not',act:ato,tgt:{type:ato==='burn'?'any':dentro?'ingroup':'outsider'},cond:{type:'always'},window:6};
    return {verb:'do',act:'compensate',tgt:{type:'any'},cond:ato==='burn'?{type:'fire'}:{type:'attacked',of:'group'},window:6};
  }
  // Cada um pesa o que sofreu, o que fez e o laço com quem causou: a vítima quer proibir, mas quem gosta do autor prefere o reparo; quem praticou, reparar ou nada.
  function vote(s,members,ato){
    const placar={proibir:0,reparar:0,nada:0},exc=EXCECAO[ato];
    if(exc)placar.condicao=0;
    const l=losses(s,members,ato);
    members.forEach((a,i)=>{
      const sofreu=l[i]>0?1:0, fez=(s.danos||[]).some(d=>d.ato===ato&&d.autor===a.id)?1:0;
      const autores=[...new Set((s.danos||[]).filter(d=>d.ato===ato&&d.autor>=0&&d.autor!==a.id&&d.vitima===a.id).map(d=>d.autor))];
      const laco=autores.length?autores.reduce((v,id)=>v+clamp(a.ties?.get(id)||0),0)/autores.length:0;
      const nota={proibir:.45+.55*sofreu-.7*fez-.5*laco+.35*s.rng(), reparar:.45+.3*sofreu+.1*fez+.35*s.rng(), nada:.75-.55*sofreu+.35*fez+.35*s.rng()};
      // Proibir com exceção: agrada a quem pode vir a precisar dela (quem pratica, quem tem pouca energia) sem deixar a vítima sem nada.
      if(exc)nota.condicao=.4+.35*sofreu+.2*fez+.4*clamp((60-a.energy)/40)-.2*laco+.35*s.rng();
      placar[Object.keys(nota).sort((x,y)=>nota[y]-nota[x])[0]]++;
    });
    const [remedio,n]=Object.entries(placar).sort((x,y)=>y[1]-x[1])[0];
    return remedio!=='nada'&&n>members.length/2?remedio:null;
  }
  function propose(s,g,members,ato){
    const key=g.id+':'+ato,t=s.tot??={};
    if(s.rules.some(r=>r.danoKey===key))return;
    t.danoPropostas=(t.danoPropostas||0)+1;
    const remedio=vote(s,members,ato);
    if(!remedio){t.danoRejeitadas=(t.danoRejeitadas||0)+1;return}
    const ids=new Set(members.map(a=>a.id)),meus=(s.danos||[]).filter(d=>d.ato===ato&&ids.has(d.vitima));
    const clause=clauseFor(remedio,ato,meus.filter(d=>ids.has(d.autor)).length*2>=meus.length);
    const exc=remedio==='condicao'?EXCECAO[ato]:null;
    const label=TEXTO[ato]?TEXTO[ato][remedio]:(remedio!=='reparar'?'Não '+NOME[ato]+(clause.tgt.type==='ingroup'?' gente do grupo':clause.tgt.type==='outsider'?' gente de fora':'')+(exc?', '+exc.texto:''):'Reparar o dano quando alguém '+(ato==='burn'?'atear fogo':ato==='raid'?'saquear':'agredir'));
    const sig='dano-'+remedio+'-'+ato+'-'+clause.tgt.type;
    (s.composedDefs??={})[sig]??={clause,label};
    const r=Social.register(s,'composed',0,true,{scope:g.id,clause,label,danoKey:key,danoAto:ato,visto:s.frame});
    r.opinion=.6;
    if(exc){const may={verb:'may',act:ato,tgt:clause.tgt,cond:exc.cond};(s.composedDefs??={})[sig+'-exc']??={clause:may,label:'Pode '+NOME[ato]+', '+exc.texto.replace('salvo ','')};
      const m=Social.register(s,'composed',0,true,{scope:g.id,clause:may,label:'Exceção: '+exc.texto.replace('salvo ','pode '),danoKey:key+':exc',danoAto:ato,visto:s.frame});m.opinion=.6}
    t['danoRegra_'+remedio]=(t['danoRegra_'+remedio]||0)+1;
    s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Regra nascida de um dano · '+Social.groupName(s,g.id)+': '+label});
  }
  function expire(s){
    s.rules=s.rules.filter(r=>{
      if(!r.danoKey)return true;
      if((s.danos||[]).some(d=>d.ato===r.danoAto&&d.grupo===r.scope))r.visto=s.frame;
      if(s.groups.some(g=>g.id===r.scope)&&s.frame-r.visto<CADUCA*FPM)return true;
      s.events.push({tick:s.tick,frame:s.frame,type:'rule',agent:null,text:'Regra deixada de lado, o dano cessou · '+r.label});
      return false;
    });
  }
  function minute(s){
    if(!on(s))return;
    expire(s);
    if(!s.danos)return;
    const since=s.frame-JANELA*FPM;
    s.danos=s.danos.filter(d=>d.f>=since);
    if(Math.round(s.frame/FPM)%PASSO||!s.danos.length)return; // o 2º argumento do motor é s.acc, não o minuto
    for(const g of s.groups||[]){
      const members=g.members.map(x=>typeof x==='object'?x:s.all[x]).filter(a=>a&&!a.dead&&a.adult);
      const soma={};
      for(const d of s.danos)if(members.some(a=>a.id===d.vitima))soma[d.ato]=(soma[d.ato]||0)+d.valor;
      const maior=Object.entries(soma).sort((a,b)=>b[1]-a[1])[0];
      if(!maior)continue;
      const p=propensao(s,members,maior[0]),t=s.tot??={};
      t.danoGrupos=(t.danoGrupos||0)+1;t.danoPropensao=(t.danoPropensao||0)+p;t['dano_'+maior[0]]=(t['dano_'+maior[0]]||0)+1;
      if(s.cfg.danoRegra!==0&&members.length>1&&s.rng()<p)propose(s,g,members,maior[0]);
    }
  }
  return {note,after,propensao,minute};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Danos',ordem:271,mod:Danos});