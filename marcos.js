/* Marcos políticos: quando surgem autoridade, Estados, justiça, mercados e regimes de coordenação.
   Este módulo só observa: não decide nada nem favorece nenhum arranjo. A cada minuto ele olha o que as outras partes do
   simulador produziram (deferência entre pessoas, Estados, exércitos, multas, fluxos de bens, fundos coordenados...)
   e confere uma lista de marcos, cada um com um critério simples e explícito (veja DEF). Guarda:
     s.marcos.first[id]   quando o marco apareceu pela primeira vez e o que o fez aparecer;
     s.marcos.now[id]     se vale agora; since/lost: desde quando vale ou quando deixou de valer; mins: minutos em que valeu;
     s.marcos.log         linha do tempo (apareceu, deixou de valer, voltou);
     m.marcos             série por minuto (modos de decisão, concentração de poder, Estados, canais econômicos, fundos, por grupo),
                          que a aba "Estados e regimes" da análise desenha. */
const Marcos = (() => {
  'use strict';
  const {min,max,floor,sqrt}=Math;
  const FPM=120;
  const CATS={aut:'Autoridade e deferência',est:'Estado e coerção',jus:'Justiça e sanção',eco:'Economia política',com:'Bens comuns e coordenação'};
  const CHANNELS={reciprocidade:['gift','repay','compensation'],redistribuicao:['common','tribute'],mercado:['trade','credit'],assalariamento:['wage','work'],senhorial:['rent'],escravista:['forced'],saque:['raid']};
  const CHANNEL_NAME={reciprocidade:'Reciprocidade',redistribuicao:'Redistribuição',mercado:'Troca e crédito',assalariamento:'Trabalho pago',senhorial:'Renda de uso',escravista:'Trabalho forçado',saque:'Apropriação'};
  const nm=(s,id)=>s.all?.[id]?.name||'?';
  const gname=(s,id)=>typeof Social!=='undefined'?Social.groupName(s,id):'grupo '+id;
  const M=s=>s.marcos??={first:{},now:{},since:{},lost:{},mins:{},detail:{},log:[],top:[],n:0};
  const list=(a,k=3)=>a.slice(0,k).join(', ')+(a.length>k?' e mais '+(a.length-k):'');
  const MODE_CODE={chefe:'chefe',conselho:'conselho',assembleia:'assembleia',consenso:'consenso',ninguem:'ninguem'};

  // ---------- Leitura do momento ----------
  // Tudo o que os critérios abaixo consultam, calculado uma vez por minuto.
  function survey(s){
    const P=s.pol||{},DOM=typeof Polity!=='undefined'?Polity.DOMAINS:['guerra','fala','partilha','juizo','rito','oficio'];
    const groups=(s.groups||[]).map(g=>{
      const members=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead);
      return {g,members,gov:g.gov||{}};
    }).filter(x=>x.members.length);
    // Deferência recebida por pessoa, em todos os domínios, e de quantos grupos vem.
    const power=new Map();let total=0;
    for(const a of s.agents){
      if(!a.defer)continue;
      for(const d of DOM)for(const [j,w] of a.defer[d]||[]){
        const b=s.all[j];if(!b||b.dead||w<.05)continue;
        let o=power.get(j);if(!o){o={recv:0,doms:{},from:new Set(),groupsFrom:new Set(),own:b.group};power.set(j,o)}
        o.recv+=w;o.doms[d]=(o.doms[d]||0)+w;o.from.add(a.id);if(a.group>=0)o.groupsFrom.add(a.group);total+=w;
      }
    }
    const ranked=[...power.entries()].sort((x,y)=>y[1].recv-x[1].recv);
    const chiefs=new Map();
    for(const {g,gov} of groups)for(const d of DOM){const x=gov[d];if(x?.mode==='chefe'&&x.holders?.length){const k=x.holders[0];if(!chiefs.has(k))chiefs.set(k,[]);chiefs.get(k).push({d,group:g.id})}}
    const states=s.est?.states||[],alive=states.filter(x=>!x.dead);
    const flows={};
    const win=(s.history||[]).slice(-15);
    for(const [k,parts] of Object.entries(CHANNELS)){let v=0;for(const x of win)for(const p of parts)v+=x.flows?.[p]||0;flows[k]=v}
    const ftot=Object.values(flows).reduce((v,x)=>v+x,0);
    const share={};for(const k in flows)share[k]=ftot>1e-6?flows[k]/ftot:0;
    let funds=[];try{funds=typeof Conselhos!=='undefined'&&s.cons?Object.values(s.cons.F):[]}catch(e){funds=[]}
    let army=null;try{army=typeof Exercito!=='undefined'?Exercito.summary(s):null}catch(e){army=null}
    return {P,DOM,groups,power,ranked,total,chiefs,states,alive,flows,share,ftot,funds,army,t:s.tot||{}};
  }

  // ---------- Marcos ----------
  // test devolve null (não vale) ou um texto curto dizendo o que fez o marco valer. `at` (opcional) é o instante em que de fato começou.
  const DEF=[];
  const mark=(id,cat,name,rule,test)=>DEF.push({id,cat,name,rule,test});

  mark('chefia','aut','Chefia','Em algum grupo, uma pessoa concentra mais da metade da deferência num domínio (guerra, partilha, julgamento, ritos, ofícios ou falar pelo grupo).',(s,v)=>{
    const out=[];for(const [id,ds] of v.chiefs)out.push(nm(s,id)+' ('+ds.map(x=>Polity.DOMAIN_TEXT[x.d]).join(', ')+')');
    return out.length?list(out):null});
  mark('chefia_multipla','aut','Chefe de vários domínios','Uma mesma pessoa é chefe em três ou mais domínios de decisão.',(s,v)=>{
    for(const [id,ds] of v.chiefs)if(ds.length>=3)return nm(s,id)+' decide '+ds.length+' domínios'+(new Set(ds.map(x=>x.group)).size>1?' em mais de um grupo':'');return null});
  mark('chefe_guerra','aut','Chefe de guerra','Alguém é o chefe do domínio da guerra de um grupo.',(s,v)=>{
    const o=[];for(const [id,ds] of v.chiefs)if(ds.some(x=>x.d==='guerra'))o.push(nm(s,id));return o.length?list(o):null});
  mark('conselho','aut','Conselho','Um grupo decide algum domínio por um conselho de poucas pessoas (três com deferência destacada).',(s,v)=>{
    const o=[];for(const {g,gov} of v.groups)for(const d of v.DOM)if(gov[d]?.mode==='conselho')o.push(g.name+': '+Polity.DOMAIN_TEXT[d]);return o.length?list(o):null});
  mark('assembleia','aut','Assembleia ou consenso','Um grupo decide algum domínio por votação ampla ou só por consenso.',(s,v)=>{
    const o=[];for(const {g,gov} of v.groups)for(const d of v.DOM)if(gov[d]?.mode==='assembleia'||gov[d]?.mode==='consenso')o.push(g.name+': '+Polity.DOMAIN_TEXT[d]);return o.length?list([...new Set(o)],4):null});
  mark('acefalo','aut','Grupo sem chefes','Um grupo de quatro ou mais pessoas não tem chefe nem conselho em nenhum domínio.',(s,v)=>{
    for(const {g,members,gov} of v.groups)if(members.length>=4&&v.DOM.every(d=>!gov[d]||['ninguem','assembleia','consenso'].includes(gov[d].mode)))return g.name+' ('+members.length+' pessoas)';return null});
  mark('lider_entre_grupos','aut','Liderança entre grupos','Uma pessoa recebe deferência de gente de dois ou mais grupos que não são o dela.',(s,v)=>{
    for(const [id,o] of v.ranked){const outside=[...o.groupsFrom].filter(g=>g!==o.own);if(outside.length>=2&&o.recv>=3)return nm(s,id)+' é ouvido por '+outside.length+' grupos de fora'}return null});
  mark('poder_concentrado','aut','Poder concentrado','A pessoa mais ouvida do vale recebe mais de um quinto de toda a deferência, num vale com ao menos dez pessoas.',(s,v)=>{
    if(s.agents.length<10||!v.total||!v.ranked.length)return null;const [id,o]=v.ranked[0],sh=o.recv/v.total;return sh>=.2?nm(s,id)+' concentra '+Math.round(sh*100)+'%':null});

  mark('proto_estado','est','Proto-Estado (leitura)','Alguém concentra três ou mais domínios num grupo de doze ou mais e recebe tributo de outros grupos (leitura de polity.js).',(s,v)=>{
    const t=(v.P.readings||[]).find(r=>r.k==='estado');return t?t.t:null});
  mark('estado','est','Estado','Alguma das regras de estado.js detectou um centro de poder que cobra e protege (qualquer origem).',(s,v)=>{
    const st=v.states;return st.length?st.length+' já formado(s), '+v.alive.length+' vivo(s)':null});
  for(const [k,label] of Object.entries(typeof Estado!=='undefined'?Estado.ORIGIN:{})){
    mark('estado_'+k,'est','Estado por '+label,'Um Estado nasceu desta origem: '+label+'.',(s,v)=>{
      const st=v.states.filter(x=>x.origin===k);return st.length?st.map(x=>nm(s,x.ruler)).slice(0,3).join(', ')+(st.some(x=>!x.dead)?' (vivo)':' (já caiu)'):null});
  }
  mark('estado_policia','est','Estado com policiais','Um Estado vivo mantém pessoas pagas para impor a cobrança e coibir saque.',(s,v)=>{
    const st=v.alive.filter(x=>x.enforcers?.length);return st.length?st.reduce((n,x)=>n+x.enforcers.length,0)+' policiais em '+st.length+' Estado(s)':null});
  mark('estado_multigrupo','est','Estado sobre vários grupos','Um Estado vivo governa dois ou mais grupos ao mesmo tempo.',(s,v)=>{
    const st=v.alive.filter(x=>x.groups?.size>=2);return st.length?st.map(x=>x.groups.size+' grupos sob '+nm(s,x.ruler)).join('; '):null});
  mark('imposto','est','Cobrança regular','Algum Estado já arrecadou comida dos súditos.',(s,v)=>v.t.estTaxUnits>0?'arrecadado '+v.t.estTaxUnits.toFixed(1)+' unidades':null);
  mark('estado_crise','est','Estado em crise','Houve motim de policiais, ruptura de um grupo ou rebelião contra algum governante.',(s,v)=>{
    const a=v.t.estMutiny||0,b=v.t.estSecession||0,c=v.t.estOverthrown||0;return a+b+c?a+' motins, '+b+' rupturas, '+c+' rebeliões':null});
  mark('estado_queda','est','Queda de Estado','Um Estado acabou: o governante foi derrubado ou ficou sem súditos.',(s,v)=>{
    const n=(v.t.estFell||0)+(v.t.estOverthrown||0);return n?n+' queda(s)':null});
  mark('guerra','est','Guerra entre grupos','Dois grupos entraram em guerra declarada.',(s,v)=>{
    const n=v.P.warsStarted||0;return n?n+' guerra(s) iniciada(s), '+(v.P.wars||[]).filter(w=>!w.over).length+' em curso':null});
  mark('exercito','est','Exército','Um grupo reuniu homens para marchar (exercito.js).',(s,v)=>v.army?.formados?v.army.formados+' formado(s), '+v.army.ativos+' ativo(s), '+v.army.homens+' homens':null);
  mark('tributo_grupos','est','Tributo entre grupos','Há pacto de tributo, rendição ou vassalagem entre grupos.',(s,v)=>{
    const n=s.pacts.filter(p=>['tribute','surrender','vassal'].includes(p.kind)&&(p.ga!=null||p.gb!=null)).length;return n?n+' pacto(s) ativo(s)':null});
  mark('escribas','est','Registro por escrito','Uma casa de tabuletas guarda dez ou mais registros de pactos.',(s,v)=>{
    const h=(s.arch?.houses||[]).filter(x=>!x.dead&&x.tablets>=10);return h.length?h.length+' casa(s), '+h.reduce((n,x)=>n+x.tablets,0)+' tabuletas':null});

  mark('multas','jus','Multas','Quem flagra uma infração já cobrou multa graduada.',(s,v)=>v.P.fines>0?v.P.fines+' multa(s)':null);
  mark('wergeld','jus','Compensação de sangue','Uma morte foi encerrada com pagamento à família.',(s,v)=>v.P.wergeld>0?v.P.wergeld+' compensação(ões)':null);
  mark('normas_locais','jus','Normas votadas para lugares','Frequentadores votaram uma norma local para um fundo ou lugar.',(s,v)=>{
    const n=s.rules.filter(r=>r.site!=null).length;return n?n+' norma(s) local(is)':null});
  mark('normas_emergentes','jus','Normas emergentes','Costumes difundidos entre muitos viraram norma geral ou de grupo.',(s,v)=>{
    const n=s.rules.filter(r=>r.emergent).length;return n?n+' norma(s) emergente(s)':null});
  mark('normas_espelho','jus','Obrigação contrária a uma proibição','Uma norma que manda fazer o que outra norma proíbe está em vigor (veja Conduct.MIRROR).',(s,v)=>{
    if(typeof Conduct==='undefined')return null;const pos=new Set(Object.values(Conduct.MIRROR).filter(k=>k!=='care'));
    const o=s.rules.filter(r=>pos.has(r.kind)).map(r=>r.kind);return o.length?list([...new Set(o)],5):null});

  mark('mercado','eco','Lugar de trocas','Há um lugar onde se troca com frequência.',(s,v)=>v.P.markets?.length?v.P.markets.length+' lugar(es)':null);
  mark('moeda','eco','Meio de troca','Um bem passa de mão em mão como pagamento, sem ser consumido.',(s,v)=>s.stats?.money?s.stats.money.name+' ('+Math.round((s.stats.money.acc||0)*100)+'% de aceitação percebida)':null);
  mark('credito','eco','Crédito','Marcas de crédito foram emitidas.',(s,v)=>s.stats?.issued>0||s.stats?.tokens>0?(s.stats.tokens||0)+' marcas em circulação':null);
  mark('propriedade','eco','Propriedade reconhecida','Há objetos cuja reivindicação é respeitada por outros.',(s,v)=>s.stats?.properties>0?s.stats.properties+' objeto(s)':null);
  for(const [k,parts] of Object.entries(CHANNELS)){
    if(k==='saque')continue;
    mark('canal_'+k,'eco','Predomínio: '+CHANNEL_NAME[k].toLowerCase(),'Esse canal responde por mais de 35% do que circulou nos últimos 15 minutos (sem contar o que cada um guarda para si).',(s,v)=>v.ftot>1&&v.share[k]>=.35?Math.round(v.share[k]*100)+'% da circulação':null);
  }
  mark('canal_saque','eco','Predomínio: apropriação','A apropriação (saque) responde por mais de 35% do que circulou nos últimos 15 minutos.',(s,v)=>v.ftot>1&&v.share.saque>=.35?Math.round(v.share.saque*100)+'% da circulação':null);
  mark('trabalho_pago','eco','Trabalho pago','Houve pagamento por trabalho entregue.',(s,v)=>{
    const x=(s.history||[]).reduce((n,m)=>n+(m.flows?.wage||0)+(m.flows?.work||0),0);return x>0?x.toFixed(1)+' unidades':null});
  mark('renda','eco','Renda de uso','Alguém repassou parte do que extraiu de recurso alheio.',(s,v)=>{
    const x=(s.history||[]).reduce((n,m)=>n+(m.flows?.rent||0),0);return x>0?x.toFixed(1)+' unidades':null});
  mark('trabalho_forcado','eco','Trabalho forçado','Houve entrega de bens sob cativeiro ou coerção.',(s,v)=>{
    const x=(s.history||[]).reduce((n,m)=>n+(m.flows?.forced||0),0);return x>0?x.toFixed(1)+' unidades':null});

  mark('fundo','com','Fundo comum construído','Os habitantes ergueram ao menos um fundo comum.',(s,v)=>{
    const n=s.world.funds.filter(f=>f.built).length;return n?n+' fundo(s)':null});
  mark('templo','com','Templo','Um templo foi construído.',(s,v)=>s.temples?.length?s.temples.length+' templo(s)':null);
  mark('bandeira','com','Bandeira de grupo','Um grupo fincou uma bandeira.',(s,v)=>{
    const n=(s.flags||[]).filter(f=>!f.dead).length;return n?n+' bandeira(s)':null});
  for(const k of ['fichas','plano','jfi']){
    const names={fichas:'Fundo com fichas de trabalho',plano:'Fundo com planejador',jfi:'Fundo por iteração participativa'};
    const what={fichas:'Um fundo passou a controlar a retirada por fichas de trabalho.',plano:'Um fundo passou a seguir um plano central de produção e retirada.',jfi:'Um fundo passou a ajustar a produção por rodadas de propostas entre os membros.'};
    mark('regime_'+k,'com',names[k],what[k],(s,v)=>{
      // A regra é votada bem a bem (RF-12): vale quando ao menos um bem do fundo segue esse regime.
      if(typeof FundoMostra!=='undefined'&&FundoMostra.on(s)){const f=v.funds.map(C=>[C,FundoMostra.bensCom(s,C,k)]).filter(x=>x[1].length);
        return f.length?f.length+' fundo(s): '+f.map(([C,B])=>'fundo '+(C.id+1)+(B.includes('resto')?'':' ('+B.map(b=>FundoMostra.bem(b).toLowerCase()).join(', ')+')')).join(', '):null}
      const f=v.funds.filter(C=>C.regime===k);return f.length?f.length+' fundo(s): '+f.map(C=>'fundo '+(C.id+1)).join(', '):null});
  }
  mark('federacao','com','Federação de fundos','Dois ou mais fundos se coordenam como uma federação.',(s,v)=>{const f=v.funds.filter(C=>C.fed!=null);return f.length?f.length+' fundo(s) federado(s)':null});
  mark('planejador_firme','com','Planejador entrincheirado','O planejador de um fundo se manteve no posto contra a vontade de parte dos membros.',(s,v)=>{const f=v.funds.filter(C=>C.entrenched);return f.length?f.map(C=>'fundo '+(C.id+1)).join(', '):null});

  // ---------- Ciclo ----------
  function init(s){M(s)}
  function minute(s,m){
    if(!s.pol||!s.groups)return;
    const R=M(s),v=survey(s),t=s.frame;
    const active=[];
    for(const d of DEF){
      let r=null;
      try{r=d.test(s,v)}catch(e){r=null}
      if(r){
        active.push(d.id);R.mins[d.id]=(R.mins[d.id]||0)+1;R.detail[d.id]=r;
        if(!R.first[d.id]){R.first[d.id]={frame:t,detail:r};R.log.push({frame:t,id:d.id,ev:'surgiu',detail:r})}
        else if(!R.now[d.id])R.log.push({frame:t,id:d.id,ev:'voltou',detail:r});
        if(!R.now[d.id])R.since[d.id]=t;
        R.now[d.id]=true;
      }else if(R.now[d.id]){
        R.now[d.id]=false;R.lost[d.id]=t;R.log.push({frame:t,id:d.id,ev:'deixou de valer',detail:R.detail[d.id]||''});
      }
    }
    if(R.log.length>400)R.log.splice(0,R.log.length-400);
    // Série por minuto.
    const modes={chefe:0,conselho:0,assembleia:0,consenso:0,ninguem:0};
    const byGroup={};
    for(const {g,members,gov} of v.groups){
      const row={n:members.length,h:+(g.hier||0).toFixed(2),c:{},m:{}};
      for(const d of v.DOM){const x=gov[d];if(!x)continue;modes[x.mode]=(modes[x.mode]||0)+1;row.c[d]=+x.c.toFixed(2);row.m[d]=MODE_CODE[x.mode]||x.mode}
      byGroup[g.id]=row;
    }
    const top=v.ranked.slice(0,5).reduce((n,[,o])=>n+o.recv,0);
    const leaders=v.ranked.filter(([,o])=>o.recv>=2).length;
    const alive=v.alive;
    const sts={vivos:alive.length,total:v.states.length,legit:alive.length?alive.reduce((n,x)=>n+x.legit,0)/alive.length:0,
      tax:alive.length?alive.reduce((n,x)=>n+x.tax*(1+(x.asym||0)),0)/alive.length:0,pol:alive.reduce((n,x)=>n+(x.enforcers?.length||0),0),
      grupos:alive.reduce((n,x)=>n+(x.groups?.size||0),0),coletado:alive.reduce((n,x)=>n+(x.collected||0),0)};
    const fundReg={livre:0,fichas:0,plano:0,jfi:0,fed:0,firme:0};
    for(const C of v.funds){
      // Um fundo com regras diferentes por bem conta uma vez em cada regime que usa.
      for(const k of typeof FundoMostra!=='undefined'&&FundoMostra.on(s)?new Set(Object.values(FundoMostra.adotados(s,C))):[C.regime])fundReg[k]=(fundReg[k]||0)+1;
      if(C.fed!=null)fundReg.fed++;if(C.entrenched)fundReg.firme++}
    m.marcos={modes,topShare:v.total?v.ranked[0]?v.ranked[0][1].recv/v.total:0:0,top5Share:v.total?top/v.total:0,leaders,
      states:sts,wars:(v.P.wars||[]).filter(w=>!w.over).length,armies:v.army?.ativos||0,share:v.share,funds:fundReg,
      active:active.length,ever:Object.keys(R.first).length,total:DEF.length,g:byGroup};
    // Quem mais recebe deferência agora.
    R.top=v.ranked.slice(0,10).map(([id,o])=>({id,name:nm(s,id),group:s.all[id]?.group??-1,recv:+o.recv.toFixed(2),followers:o.from.size,groupsFrom:o.groupsFrom.size,doms:Object.fromEntries(Object.entries(o.doms).map(([d,w])=>[d,+w.toFixed(2)])),
      chief:(v.chiefs.get(id)||[]).map(x=>x.d)}));
  }
  const status=(s,id)=>{const R=s.marcos;if(!R)return 'nunca';return R.now[id]?'vale':R.first[id]?'já valeu':'nunca'};
  return {DEF,CATS,CHANNELS,CHANNEL_NAME,init,minute,survey,status};
})();
