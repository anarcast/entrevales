/* entes.js — Lados de pacto que são entes reificados (SPEC §10, parte genérica; Issue #146).
   Um pacto pode trazer p.ea / p.eb = {kind, id, signerId, authMode, mandateRef} no lugar de (ou junto com) p.a/p.b/p.ga/p.gb.
     kind       'agent' | 'group' | 'state' | 'muni' | 'fund'
     id         id do ente (agente, grupo, Estado em s.est.states, município em s.est.munis, fundo em s.world.funds)
     signerId   quem assinou pelo ente
     authMode   'office' (padrão): fala pelo ente quem ocupa o cargo agora (o governante, o prefeito, o líder);
                'signer': fala quem assinou, enquanto vivo; depois, quem ocupa o cargo;
                'mandate': fala quem assinou enquanto ainda tiver o mandato (mandateRef = {kind,id} do cargo, por omissão o próprio ente);
                perdido o mandato, fala quem ocupa o cargo.
   As funções devolvem undefined quando o lado não tem ente (p.ea/p.eb ausente): social.js segue então com p.a/p.b/p.ga/p.gb
   como sempre. Nenhum pacto de hoje traz p.ea/p.eb, então nada muda até um módulo passar a criá-los. */
const Entes = (() => {
  'use strict';
  const est=s=>s.est||{states:[],munis:[]};
  // social.js chama onSide e sideOf sem s: guarda a partida corrente (como works.js faz com CUR).
  let CUR=null;
  function init(s){CUR=s}
  function find(s,e){
    if(!e)return null;
    switch(e.kind){
      case 'agent':return s.all[e.id]||null;
      case 'group':return s.groups?.find?.(g=>g.id===e.id)||null;
      case 'state':return est(s).states.find(st=>st.id===e.id&&!st.dead)||null;
      case 'muni':return (est(s).munis||[]).find(m=>m.id===e.id&&!m.dead)||null;
      case 'fund':return s.world.funds.find(f=>f.id===e.id)||null;
    }
    return null;
  }
  // Quem ocupa o cargo do ente agora.
  function head(s,e,x=find(s,e)){
    if(!x)return null;
    const id=e.kind==='agent'?x.id:e.kind==='group'?x.leader:e.kind==='state'?x.ruler:e.kind==='muni'?x.mayor:e.kind==='fund'?(x.founder??x.owner?.id):null;
    const a=id!=null?s.all[id]:null;
    return a&&!a.dead?a:null;
  }
  function holds(s,e,a){
    const r=e.mandateRef||e,x=find(s,r);
    return !!(x&&a&&head(s,r,x)===a);
  }
  // Membro do ente: o próprio agente; quem é do grupo; o governante e os súditos do Estado; quem mora no município; quem é do fundo.
  function member(s,e,a,x=find(s,e)){
    if(!x||!a||a.dead)return false;
    switch(e.kind){
      case 'agent':return a.id===x.id;
      case 'group':return a.group===x.id;
      case 'state':return typeof Estado!=='undefined'&&Estado.stateOf(s,a)===x;
      case 'muni':return a._muni===x.id;
      case 'fund':return a.fund===x||x.members?.has?.(a.id)||x.members?.includes?.(a.id)||false;
    }
    return false;
  }
  const ent=(p,side)=>side==='a'?p.ea:p.eb;
  function onSide(p,side,a){const e=ent(p,side);return e&&CUR?member(CUR,e,a):undefined}
  function sideOf(p,a){
    if(!p.ea&&!p.eb||!CUR)return undefined;const s=CUR;
    for(const side of ['a','b']){const e=ent(p,side);if(e?member(s,e,a):side==='a'?(p.ga!=null?a.group===p.ga:p.a===a.id):(p.gb!=null?a.group===p.gb:p.b===a.id))return side}
    return null;
  }
  function repOf(s,p,side){
    const e=ent(p,side);if(!e)return undefined;
    const signer=e.signerId!=null?s.all[e.signerId]:null,live=signer&&!signer.dead?signer:null;
    const mode=e.authMode||'office';
    if(mode==='signer'&&live)return live;
    if(mode==='mandate'&&live&&holds(s,e,live))return live;
    return head(s,e)||live||null;
  }
  const KIND_NAME={state:'Estado',muni:'município',fund:'fundo',group:'grupo'};
  function sideName(s,p,side){
    const e=ent(p,side);if(!e)return undefined;
    const x=find(s,e);
    if(e.kind==='agent')return x?.name||'?';
    if(x?.name)return x.name;
    const h=head(s,e,x);
    return (KIND_NAME[e.kind]||e.kind)+(h?' de '+h.name:' '+e.id);
  }
  function sideSize(s,p,side){
    const e=ent(p,side);if(!e)return undefined;
    const x=find(s,e);if(!x)return 1;
    if(e.kind==='agent')return 1;
    if(e.kind==='group')return x.members?.length||1;
    let n=0;for(const a of s.agents)if(member(s,e,a,x))n++;
    return max1(n);
  }
  const max1=n=>n>0?n:1;
  // Compensação multilateral entre entes (SPEC §10, Issue #147). Numa dívida registrada (registro.js), quando o lado devedor ou o
  // credor é um ente (não agente), a conta é do ente: o nó no grafo de dívidas passa a ser 'E:<kind>:<id>', e não o agente que deve.
  // Dívidas de duas pessoas do mesmo fundo, Estado ou município com um terceiro somam-se no mesmo nó e podem fechar ciclos que, pessoa
  // a pessoa, não fechavam. O débito patrimonial do ente fica à parte do bolso de quem assinou: s.entesPat[nó] = {deve, compensado}.
  // Pacto entre grupos (p.ga/p.gb) também conta: a dívida é do grupo, mesmo que troque quem assina. cfg.regEntes=0 volta ao representante.
  const keyOf=(s,p,side)=>{const e=ent(p,side);if(e)return e.kind!=='agent'?'E:'+e.kind+':'+e.id:null;const g=side==='a'?p.ga:p.gb;return g!=null&&s.cfg.regEntes!==0?'E:group:'+g:null};
  function owedKeys(s,p,d){
    if(!p.ea&&!p.eb&&(p.ga==null&&p.gb==null||s.cfg.regEntes===0))return null;
    const a=s.all[d.agentId];if(!a)return null;
    const side=Social.sideOf(p,a);if(!side)return null;
    const other=side==='a'?'b':'a';
    const who=keyOf(s,p,side)??d.agentId,to=keyOf(s,p,other)??Social.repOf(s,p,other)?.id;
    if(typeof who==='string'){const L=(s.entesPat??={})[who]??={deve:0,compensado:0};L.deve=d.amount}
    return {who,to,ent:typeof who==='string'||typeof to==='string'};
  }
  function netted(s,o,net){
    if(typeof o.who==='string'){const L=(s.entesPat??={})[o.who]??={deve:0,compensado:0};L.compensado+=net;L.deve=Math.max(0,L.deve-net)}
    const t=s.tot??={};t.regNetEntes=(t.regNetEntes||0)+net;
  }
  // Legitimidade do mandato (SPEC §10.1, Issue #149). Na primeira vez que o pacto é lido, vê-se se quem assinou pelo ente ocupava o cargo
  // (holds). Assinado com mandato, obriga cada membro como sempre (fator 1). Sem mandato o pacto vale, mas a adesão interna é baixa:
  // o membro pesa a obrigação em .35 + .5 × a crença dele no ente (a.instBelief['<kind>:<id>'].s). Quem assinou se obriga por inteiro.
  // Quem é do ente desconfia de quem assinou sem mandato (observe negativo de peso .3 a cada membro, uma vez).
  // Pacto sem ente, ou de agente, fica com 1. cfg.entesMandato=0 desliga (fator 1).
  function binding(s,p,side,a){
    if(s.cfg.entesMandato===0)return 1;
    const e=ent(p,side);if(!e||e.kind==='agent'||e.signerId==null)return 1;
    if(e.bound==null){
      const sg=s.all[e.signerId];e.bound=!!(sg&&!sg.dead&&holds(s,e,sg));
      const t=s.tot??={};
      if(!e.bound){t.entesSemMandato=(t.entesSemMandato||0)+1;const x=find(s,e);if(x)for(const b of s.agents)if(b!==sg&&member(s,e,b,x))Social.observe(s,b,e.signerId,false,.3)}
      else t.entesComMandato=(t.entesComMandato||0)+1;
    }
    if(e.bound||a.id===e.signerId)return 1;
    const b=a.instBelief?.[e.kind+':'+e.id]?.s||0;
    return .35+.5*Math.min(1,Math.max(0,b));
  }
  return {init,use:init,find,head,member,holds,onSide,sideOf,repOf,sideName,sideSize,owedKeys,netted,binding};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Entes',ordem:0,mod:Entes});
