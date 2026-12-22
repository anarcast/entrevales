/* Descoberta situada e indicadores de difusão das técnicas. */
const Descoberta=(()=>{
  'use strict';
  const active=s=>s.cfg.descoberta!==0;
  const state=s=>s.descoberta??={tecnicas:new Map(),exposicoes:new Map()};
  const row=(s,id)=>{
    const rows=state(s).tecnicas;
    if(!rows.has(id))rows.set(id,{id,situacoes:{},tentativas:0,faisca:0,observacao:0,ensino:0,manual:0,inicial:0,sabem:0,registrada:false,perdas:0,perdida:false,inteligibilidadeMax:0});
    return rows.get(id);
  };
  const manual=(s,id)=>typeof Registro!=='undefined'&&Registro.hasManual?.(s,id);
  function learned(s,a,id,origem='observacao',from=null){
    if(!active(s))return;
    const r=row(s,id);
    r[origem]=(r[origem]||0)+1;
    r.ever=true;
    r.perdida=false;
    if(origem==='ensino'&&from&&typeof Lang!=='undefined')r.inteligibilidadeMax=Math.max(r.inteligibilidadeMax,Lang.intel(from,a));
  }
  function lost(s,id){
    if(!active(s))return;
    const r=row(s,id);
    if(!r.perdida){r.perdas++;r.perdida=true}
  }
  function target(s,id){
    if(typeof id!=='string'||!id)return null;
    const recipe=s.tech?.byId.get(id);
    if(recipe)return {id,kind:'receita',recipe};
    if(id.startsWith('obra:')||(!id.includes(':')&&Works.DESIGNS[id])){
      const name=id.replace(/^obra:/,'');
      return Works.DESIGNS[name]?{id:'obra:'+name,kind:'designs',name}:null;
    }
    if(id.startsWith('dev:')||(!id.includes(':')&&Technic.DEVICES[id])){
      const name=id.replace(/^dev:/,'');
      return Technic.DEVICES[name]?{id:'dev:'+name,kind:'devKnow',name}:null;
    }
    const match=id.match(/^([a-zA-Z0-9_]+)\(([a-zA-Z0-9_,]+)\)(?:#(\d+))?$/);
    if(!match)return null;
    const [,op,input,design]=match,ins=input.split(','),operation=Technic.OPS[op];
    const props=ins.map(k=>s.econ.GOODS[k]?.props);
    if(!operation||ins.length!==operation.n||props.some(p=>!p)||!operation.need?.(...props))return null;
    if(!!operation.design!==(design!==undefined))return null;
    const index=design===undefined?null:Number(design);
    if(index!==null&&(operation.dress?index>=Technic.GARMENTS.length:index>=Technic.DESIGNS.length))return null;
    return {id,kind:'receita',op,ins,design:index};
  }
  // Cada situação física deve ser indicada pelo módulo que a percebe. No máximo uma tentativa
  // por pessoa, técnica e minuto evita transformar consultas repetidas de valor em loteria por frame.
  function spark(s,a,id,situacao,peso=1){
    if(!active(s)||!a||a.dead||!situacao||!(peso>0)||!Number.isFinite(peso))return false;
    const t=target(s,id);
    if(!t)return false;
    if(t.kind==='receita'?a.tech?.has(t.id):a[t.kind]?.has(t.name))return false;
    const r=row(s,t.id),key=a.id+'|'+t.id,expos=state(s).exposicoes;
    const x=expos.get(key)||{n:0,minute:-1};
    if(x.minute===s.tick)return false;
    x.minute=s.tick;x.n++;expos.set(key,x);
    r.tentativas++;
    const label=typeof situacao==='string'?situacao:'experiencia';
    r.situacoes[label]=(r.situacoes[label]||0)+1;
    const curiosity=.5*(a.curiosity??.6)+.5*(a.strategy?.explore??.5);
    const zero=s.cfg.knowledgeZero===1?.65:1;
    const p=Math.min(.45,.015*peso*(s.cfg.innovation??1)*(.4+curiosity)*zero*(1+Math.log1p(x.n-1)));
    if(s.rng()>=p)return false;
    if(t.kind==='receita'){
      const recipe=t.recipe||Technic.recipe(s,t.op,t.ins,a.id,false,t.design);
      if(!recipe||!Technic.learn(s,a,recipe,null,false,'faisca'))return false;
      recipe.lostAt=null;
      if(!t.recipe){s.tech.stats.inventions++;s.acc.inventions=(s.acc.inventions||0)+1}
    }else{
      (a[t.kind]??=new Set()).add(t.name);
      learned(s,a,t.id,'faisca');
      if(t.kind==='designs'){s.wstats.ideas++;s.acc.ideas=(s.acc.ideas||0)+1}
      else{
        if(!s.tech.known.has(t.id)){s.tech.stats.inventions++;s.acc.inventions=(s.acc.inventions||0)+1}
        s.tech.known.set(t.id,(s.tech.known.get(t.id)||0)+1);
      }
    }
    expos.delete(key);
    return true;
  }
  function refresh(s){
    if(!active(s))return;
    const rows=state(s).tecnicas;
    for(const r of rows.values())r.sabem=0;
    for(const a of s.agents){
      if(a.dead)continue;
      for(const id of a.tech||[])row(s,id).sabem++;
      for(const id of a.designs||[])row(s,'obra:'+id).sabem++;
      for(const id of a.devKnow||[])row(s,'dev:'+id).sabem++;
    }
    for(const r of rows.values()){
      r.registrada=!!manual(s,r.id);
      if(r.sabem||r.registrada){r.ever=true;r.perdida=false}
      else if(r.ever&&!r.perdida)lost(s,r.id);
    }
    // A repetição só acompanha pessoas vivas.
    const live=new Set(s.agents.filter(a=>!a.dead).map(a=>String(a.id)));
    for(const key of state(s).exposicoes.keys())if(!live.has(key.split('|')[0]))state(s).exposicoes.delete(key);
  }
  function init(s){
    if(!active(s))return;
    for(const a of s.agents)for(const id of a.designs||[])learned(s,a,'obra:'+id,'inicial');
    refresh(s);
  }
  function summary(s){
    if(!active(s))return {};
    refresh(s);
    return Object.fromEntries([...state(s).tecnicas].map(([id,r])=>[id,{...r,situacoes:{...r.situacoes}}]));
  }
  return {spark,learned,lost,summary,init,minute:refresh};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Descoberta',ordem:900,mod:Descoberta});