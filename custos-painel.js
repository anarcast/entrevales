/* CT-14: leitura compacta dos fluxos, do tempo de combinar e do direito sobre a coisa. */
var CustosPainel=(()=>{
  const on=s=>s.cfg.painelCustos!==0;
  const forms=['ajuda','partilha','troca'];
  const relations=['dentro','fora','semGrupo'];
  const names={ajuda:'Ajuda',partilha:'Partilha',troca:'Troca',pactos:'Outros pactos',busca:'Busca sem troca'};
  const row0=()=>({n:0,volume:0});
  function state(s){return s.ctPainel??={flows:{},times:{}}}
  const group=o=>o?.group!=null&&o.group>=0?o.group:null;
  const relation=(a,b)=>group(a)==null||group(b)==null?'semGrupo':group(a)===group(b)?'dentro':'fora';
  function flow(s,kind,a,b,volume){
    if(!on(s)||!forms.includes(kind)||!a||!b||!(volume>0))return;
    const f=state(s).flows[kind]??={};
    const r=f[relation(a,b)]??=row0();r.n++;r.volume+=volume;
  }
  function giftKind(p){
    return (p.pledges||[]).some(pl=>['aid','care','help','sustain'].includes(pl.clause?.verb||pl.rule?.kind||pl.key))?'ajuda':'partilha';
  }
  function pactKind(p){
    const terms=[...(p?.ta||[]),...(p?.tb||[])];
    if(terms.some(c=>['aid','care','give','lend'].includes(c.verb)))return 'ajuda';
    if(terms.some(c=>['share','deposit'].includes(c.verb)))return 'partilha';
    return 'pactos';
  }
  function time(s,a,b,fa,fb,kind='pactos'){
    if(!on(s)||!a||!b||!(fa+fb>0))return;
    const known=Social.familiarity(a,b,s.frame)>.42?'conhecidos':'estranhos';
    const f=state(s).times[kind]??={};
    const t=f[known]??={n:0,frames:0};
    t.n++;t.frames+=fa+fb;
  }
  function sources(s){
    const out={};
    for(const a of s.agents){
      if(a.dead)continue;
      for(const b of Object.values(a.instBelief||{})){
        if(!Number.isFinite(b.s))continue;
        const entries=Object.entries(b.fontes||{}).filter(([,v])=>v>0),total=entries.reduce((v,x)=>v+x[1],0);
        const scale=total>b.s?b.s/total:1;
        for(const [k,v] of entries)out[k]=(out[k]||0)+v*scale;
        if(b.s>total)out.anterior=(out.anterior||0)+b.s-total;
      }
    }
    return Object.entries(out).sort((a,b)=>b[1]-a[1]);
  }
  function panel(s,{row,help,pct,n,safe}){
    if(!on(s))return '';
    const B=s.ctPainel||{},flows=B.flows||{},times=B.times||{};
    const num=x=>n(x||0,1),fmt=t=>t?.n?num(t.frames/(2*t.n))+' quadros ('+t.n+')':'–';
    const totals=forms.map(k=>relations.reduce((v,r)=>v+(flows[k]?.[r]?.volume||0),0));
    const flowRows=forms.map(k=>{const f=flows[k]||{};return row(names[k],
      'Dentro '+num(f.dentro?.volume)+' · Entre '+num(f.fora?.volume)+' · Sem grupo '+num(f.semGrupo?.volume))}).join('');
    const timeRows=[...forms,'pactos','busca'].map(k=>row(names[k],fmt(times[k]?.conhecidos)+'  /  '+fmt(times[k]?.estranhos))).join('');
    const src=sources(s),sum=src.reduce((v,x)=>v+x[1],0),labels=typeof ReifyPratica!=='undefined'?ReifyPratica.labels:{};
    const top=src.slice(0,5),other=src.slice(5).reduce((v,x)=>v+x[1],0);if(other>0)top.push(['outras',other]);
    return '<div class="an-inset">'+forms.map((k,i)=>'<div>'+names[k]+'<b>'+num(totals[i])+'</b></div>').join('')+'</div>'+
      '<section class="an-block an-gap"><h3>Movimentações por relação</h3>'+help('Unidades físicas entregues ou retiradas. Dentro do grupo, entre grupos e quando alguém está sem grupo.')+flowRows+'</section>'+
      '<section class="an-block an-gap"><h3>Tempo de combinar</h3>'+help('Quadros médios de ocupação por pessoa, com número de encontros entre parênteses. Conhecidos / estranhos.')+timeRows+'</section>'+
      '<section class="an-block an-gap"><h3>De onde vem a crença</h3>'+(sum>0?top.map(([k,v])=>row(safe(labels[k]||k),pct(v/sum))).join(''):help('Ainda não há crenças registradas.'))+'</section>';
  }
  const ownerName=(s,dn)=>{
    if(!dn)return 'Sem dono identificado';
    const i=+dn.slice(1);return dn[0]==='g'?(s.groups.find(x=>x.id===i)?.name||'Grupo '+i):(s.all[i]?.name||'Pessoa '+i);
  };
  function right(s,o,dn){
    if(!dn||!Number.isFinite(o.x)||!Number.isFinite(o.y))return {sum:0,count:0};
    const inside=a=>dn[0]==='g'?a.group===+dn.slice(1)||a.adopt?.has(+dn.slice(1)):
      a.id===+dn.slice(1)||!!a.cave&&a.cave===s.all[+dn.slice(1)]?.cave;
    let sum=0,count=0;
    for(const a of s.agents){
      if(a.dead||!a.adult||inside(a)||Math.hypot((a.cave||a).x-o.x,(a.cave||a).y-o.y)>(o.r||0)+260)continue;
      count++;sum+=Direito.de(s,a,o,dn);
    }
    return {sum,count};
  }
  function property(s,o,esc){
    if(!on(s)||!o||!['land','cave','work','fund','animal'].includes(o.kind)||typeof Direito==='undefined')return '';
    const dn=Direito.dono(s,o),owner=Social.owner(s,o),r=right(s,o,dn);
    let force=Number.isFinite(o.recog)?Math.round(100*o.recog)+'%':owner?owner.strength.toFixed(2)+' de reivindicação':'Sem medida';
    if(o.guards?.size)force+=' · '+o.guards.size+' vigia(s)';
    const norms=new Set();
    for(const [k,v] of o.rules instanceof Map?o.rules:Object.entries(o.rules||{}))norms.add(v?.label||k);
    if(o.accessRule)norms.add(o.accessRule.label||o.accessRule.kind||'Regra de acesso');
    for(const p of s.pacts||[])if(!p.dead&&!p.ended&&!p.misunderstood&&(p.ta||[]).concat(p.tb||[]).some(c=>c.obj===o.uid))norms.add(p.label||Social.kindName(p.kind));
    const titles=(s.arch?.houses||[]).flatMap(h=>h.dead?[]:(h.titles||[]).filter(t=>t.active&&t.obj===o.uid).map(t=>({h,t}))).sort((a,b)=>b.t.frame-a.t.frame);
    const copies=s.agents.reduce((v,a)=>v+(a.dead?0:(a.titleCopies||[]).filter(t=>t.obj===o.uid&&t.active).length),0);
    const titleRows=titles.slice(0,3).map(({h,t})=>esc(ownerName(s,t.owner))+' · casa '+esc(h.id+1)+' · '+Math.floor(t.frame/120)+' min');
    const liens=typeof CartorioGarantias!=='undefined'?CartorioGarantias.list(s,o):[];
    const acceptance=s.cfg.direito===0?'Desligado':r.count?Math.round(100*r.sum/r.count)+'% · '+r.count+' vizinhos avaliados':'Sem vizinhos avaliados';
    return '<section><h4>Força e direito</h4><p class="subtle">Dono de fato: '+esc(ownerName(s,dn))+'<br>Força: '+esc(force)+
      '<br>Direito aceito: '+esc(acceptance)+'<br>Normas: '+esc([...norms].slice(0,3).join('; ')||'Nenhuma identificada')+
      '<br>Títulos ativos: '+(titleRows.join('<br>')||'Nenhum')+(titles.length>3?' +'+(titles.length-3):'')+(copies?'<br>Cópias em mãos: '+copies:'')+liens.map(g=>'<br>Garantia '+esc(g.status)+': '+esc((g.remaining||0).toFixed(2))+' em comida, credor '+esc(s.all[g.creditor]?.name||g.creditor)).join('')+'</p></section>';
  }
  return {on,flow,giftKind,pactKind,time,panel,property};
})();
