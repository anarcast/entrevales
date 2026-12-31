/* TC-2: contas de trabalho a partir de linhas anotadas por quem trabalhou. */
var ContaHoras = (() => {
  'use strict';
  const FPM = 120, ID = 'contaHoras', KINDS = new Set(['anotarHoras','publicarHoras','lerHoras','conferirHoras']);
  const on = s => s.cfg.contaHoras !== 0 && LivroTempo.on(s) && Tecnicas.on(s);
  const add = (bag, k, n) => { if (n > 0) bag[k] = (bag[k] || 0) + n };
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const own = a => a.contaHoras ??= { pendentes: [], linhas: [], leituras: {}, comum: {}, trocas: {} };
  function init(s) {
    Tecnicas.def(ID,{ativa:on,nome:'Contar o trabalho incorporado',serve:['erro','falta','calote'],passos:['anotar','somar','repartir','insumos','desgaste','voltas'],troca:{repartir:['peso','principal','falta','isolado'],ir:['sim','nao']}});
  }
  function linha(s,a,e) {
    if (!on(s) || !e.adulto || Tecnicas.grau(a,ID)<2) return;
    const P=own(a).pendentes;
    P.push({tipo:e.tipo,q:e.q,ir:(e.chegou??e.acabou)-e.saiu,bens:{...e.bens},insumos:{...e.insumos},desgaste:{...e.desgaste},destino:e.destino,refaz:e.refaz});
    if(P.length>60)P.shift();
  }
  // A regra de reparticao fica inscrita na linha e conserva a soma do tempo e dos insumos.
  function agrega(linhas) {
    const rows={},comum={};
    for(const l of linhas){
      const t=Math.max(0,l.q-(l.irConta===false?l.ir:0))/FPM,B=Object.entries(l.bens).filter(([,n])=>n>0);
      if(!B.length){const ramo=LivroTempo.ramo(l.tipo);if(ramo!=='descanso'&&(!l.comum||l.comum.includes(ramo)))add(comum,ramo,t);continue}
      const weights=B.map(([k,n],i)=>l.repartir==='principal'?Number(i===0):l.repartir==='falta'?n*(l.falta?.[k]??1):l.repartir==='isolado'?n*(l.isolado?.[k]??1):n);
      const total=weights.reduce((a,b)=>a+b,0);
      for(let i=0;i<B.length;i++){
        const [k,n]=B[i],p=weights[i]/total,r=rows[k]??={tempo:0,un:0,insumos:{}};
        r.tempo+=t*p;r.un+=n;
        for(const bag of [l.insumos,l.desgaste])for(const [j,v] of Object.entries(bag||{}))add(r.insumos,j,v*p);
      }
    }
    return {rows,comum};
  }
  // Uma volta por oficina: utiliza exclusivamente os valores anteriormente recebidos.
  function volta(rows,anterior={}) {
    const valores={};
    for(const [k,r] of Object.entries(rows)){
      if(!(r.un>0))continue;
      let t=r.tempo; const faltam=new Set();
      for(const [j,n] of Object.entries(r.insumos)){const v=anterior[j];if(v==null){faltam.add(j);continue}t+=n*(typeof v==='number'?v:v.valor);for(const x of v.faltam||[])if(anterior[x]==null)faltam.add(x)}
      valores[k]={valor:t/r.un,incompleto:faltam.size>0,faltam:[...faltam]};
    }
    return valores;
  }
  // A importação só tem preço de trabalho se quem a recebeu conhece o bem que entregou.
  function troca(s,a,b,k,n,other,back){
    if(!on(s)||!(n>0&&back>0)||a.group===b.group&&a.group>=0)return;
    for(const [p,recebe,q,entrega,v] of [[a,other,back,k,n],[b,k,n,other,back]]){
      if(Tecnicas.grau(p,ID)<2)continue;
      const C=own(p);C.trocas??={};C.trocas[recebe]={entrega,razao:v/q,frame:s.frame};
    }
  }
  function imports(s,C,rows,prior){
    for(const [k,x] of Object.entries(C.trocas||{})){
      if(rows[k]||s.frame-x.frame>30*FPM||!prior[x.entrega])continue;
      const v=prior[x.entrega];prior[k]={valor:v.valor*x.razao,incompleto:v.incompleto,faltam:v.faltam||[]};
    }
  }
  // O acordo só é debatido com membros que chegaram ao mesmo lugar e entendem os passos.
  const categorias=['voltar','cuidar','anotar','reunir','vigiar','guerra','obra','retirar','conviver','outros'];
  function convencao(s,a,site){
    const g=s.groups.find(g=>g.id===a.group);if(!g)return null;
    if(g.contaHoras)return g.contaHoras;
    const M=g.members.map(id=>s.all[id]).filter(p=>p&&!p.dead&&p.adult),P=M.filter(p=>dist(p,site)<65&&Tecnicas.grau(p,ID)>=2);
    if(P.length<2||P.length*2<M.length)return null;
    const vote=pred=>{const B=new Map(P.map(p=>[p.id,pred(p)]));return Polity.tally(s,g,'juizo',[...B.values()].filter(Boolean).length,P.length,B).ok};
    const fav=p=>Tecnicas.ficha(p,ID).versao.repartir||'peso';
    const repartir=['peso','principal','falta','isolado'].find(k=>vote(p=>fav(p)===k));if(!repartir)return null;
    const comum=categorias.filter(k=>vote(p=>own(p).linhas.some(l=>LivroTempo.ramo(l.tipo)===k)||k==='anotar'));
    g.contaHoras={repartir,irConta:vote(p=>Tecnicas.ficha(p,ID).versao.ir!=='nao'),comum,quando:s.frame};return g.contaHoras;
  }
    // Um colega pode contestar a mão-de-obra declarada com as suas próprias observações.
  // A divergência publicada é um testemunho, sem declarar fraude nem corrigir a conta automaticamente.
  function divergencias(C,rows){
    const meus=agrega(C.linhas).rows,R=[];
    for(const [k,r] of Object.entries(rows||{})){
      const m=meus[k];if(!m||!(m.un>0&&r.un>0&&m.tempo>0))continue;
      const proprio=m.tempo/m.un,declarado=r.tempo/r.un;
      if(declarado>1.3*proprio)R.push({k,proprio,declarado,amostra:m.un});
    }
    return R;
  }
  function options(s,a,ctx){
    if(!on(s)||!a.adult||Tecnicas.grau(a,ID)<2)return;
    const C=own(a),ap=Tecnicas.sente(a,Tecnicas.DEFS.get(ID));
    if(C.pendentes.length>=4)ctx.consider({kind:'anotarHoras',site:a.cave,t:.2},.12*C.pendentes.length+.1*ap-ctx.work(.2)-ctx.travel(a.cave));
    if(!a.writing_system||s.cfg.epistemology===0)return;
    for(const h of s.arch?.houses||[]){
      if(h.dead||dist(a,h)>350)continue;
      if(C.linhas.length&&Knowledge.affordable(a,'clay')&&s.frame-(C.publicou??-1e9)>2*FPM)
        ctx.consider({kind:'publicarHoras',site:h,t:.4},.1*Math.min(C.linhas.length,12)+.15*ap-ctx.work(.4)-ctx.travel(h));
      for(const r of s.knowledge?.records||[]){
        if(r.kind!=='contaHoras'||r.site!==h||r.holder===a.id||!Knowledge.valid(s,r))continue;
        if(C.leituras[r.holder]?.id===r.id&&!(C.conferidos||[]).includes(r.id)&&Knowledge.affordable(a,'clay')&&divergencias(C,r.rows).length){ctx.consider({kind:'conferirHoras',site:h,record:r.id,t:.4},.5+.15*ap-ctx.work(.4)-ctx.travel(h));continue} if((C.leituras[r.holder]?.id??-1)>=r.id)continue;
        ctx.consider({kind:'lerHoras',site:h,record:r.id,t:.2},.2+.12*ap-ctx.work(.2)-ctx.travel(h));
      }
    }
  }
  function finish(s,a,t){
    if(!on(s)||Tecnicas.grau(a,ID)<2||dist(a,t.site)>65||a.dentro)return 0;
    const C=own(a),f=Tecnicas.ficha(a,ID);
    if(t.kind==='anotarHoras'){
      const P=C.pendentes.splice(0,12);if(!P.length)return 0;const regra=s.groups.find(g=>g.id===a.group)?.contaHoras;const isolados=agrega(C.linhas.filter(l=>Object.keys(l.bens).length===1)).rows;
      for(const l of P){l.repartir=regra?.repartir||f.versao.repartir||'peso';l.irConta=regra?.irConta??(f.versao.ir!=='nao');l.comum=regra?.comum;l.isolado=Object.fromEntries(Object.entries(isolados).map(([k,r])=>[k,r.tempo/r.un]));l.falta=Object.fromEntries(Object.keys(l.bens).map(k=>[k,1/(.1+(a.stock[k]||0))]));C.linhas.push(l)}
      if(C.linhas.length>120)C.linhas.splice(0,C.linhas.length-120);
    }else if(t.kind==='conferirHoras'){
      const r=(s.knowledge?.records||[]).find(r=>r.id===t.record&&r.kind==='contaHoras'&&r.site===t.site&&Knowledge.valid(s,r));
      if(!r||C.leituras[r.holder]?.id!==r.id||!a.writing_system)return 0;const duvidas=divergencias(C,r.rows);if(!duvidas.length)return 0;
      const nota=Knowledge.record(s,a,'contaHorasContestacao','clay',{site:t.site,conta:r.id,duvidas});if(!nota)return 0; (C.conferidos??=[]).push(r.id);if(C.conferidos.length>60)C.conferidos.shift();
    }else if(t.kind==='lerHoras'){
      const r=(s.knowledge?.records||[]).find(r=>r.id===t.record&&r.kind==='contaHoras'&&r.site===t.site&&Knowledge.valid(s,r));
      if(!r||!a.writing_system)return 0;C.leituras[r.holder]={id:r.id,values:r.values,rows:r.rows,grupo:r.grupo,frame:r.born};
    }else{
      if(!a.writing_system||t.site.dead||!C.linhas.length||!(s.arch?.houses||[]).includes(t.site))return 0;
      const regra=convencao(s,a,t.site);const {rows,comum}=agrega(C.linhas),prior={},total={};
      const fontes=[rows,...Object.values(C.leituras).filter(x=>a.group>=0&&x.grupo===a.group&&s.frame-x.frame<30*FPM).map(x=>x.rows||{})];
      for(const fonte of fontes)for(const [k,r] of Object.entries(fonte)){const z=total[k]??={tempo:0,un:0,insumos:{}};z.tempo+=r.tempo;z.un+=r.un;for(const [j,n] of Object.entries(r.insumos))add(z.insumos,j,n)}
      for(const source of [C.valores,...Object.values(C.leituras).map(x=>x.values)])for(const [k,v] of Object.entries(source||{}))prior[k]=v;
      imports(s,C,total,prior);const valores=volta(total,prior),r=Knowledge.record(s,a,'contaHoras','clay',{site:t.site,values:valores,rows,grupo:a.group,comum,regra});
      if(!r)return 0;C.valores=valores;C.comum=comum;C.publicou=s.frame;
    }
    Tecnicas.usou(s,a,ID,t.t);return 1;
  }
  const label=(s,a,t)=>[({anotarHoras:'Anotando trabalho',publicarHoras:'Publicando conta de trabalho',lerHoras:'Lendo conta de trabalho',conferirHoras:'Conferindo conta de trabalho'})[t.kind],'build'];
  return {KINDS,on,init,linha,agrega,volta,troca,divergencias,options,finish,label};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ContaHoras',ordem:110,mod:ContaHoras});
