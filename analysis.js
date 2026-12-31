/* Painel de observação. Os cálculos abaixo só leem os minutos registrados e o estado atual dos pactos. */
const Analysis = (() => {
  'use strict';
  const safe=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const formats=[0,1,2,3].map(maximumFractionDigits=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits}));
  const n=(v,places=1)=>Number.isFinite(v)?formats[places].format(Math.abs(v)<0.5*10**(-places)?0:v):'–';
  const pct=(v,p=0)=>Number.isFinite(v)?n(v*100,p)+'%':'–';
  const gold='#ffce65',mint='#8edca5',sky='#81cbf4',coral='#ff937a',lilac='#c4acff';
  const minute=t=>n(t,2)+' min';
  const clock=frame=>minute(frame/120);
  const dot=color=>`<i aria-hidden="true" style="--ink:${color}"></i>`;
  const row=(l,r,color='')=>`<div class="an-line"><span>${l}</span><strong style="color:${color||'inherit'}">${r}</strong></div>`;
  const options=(list,selected)=>list.map(([value,label])=>`<option value="${safe(value)}"${String(value)===String(selected)?' selected':''}>${safe(label)}</option>`).join('');
  const help=text=>`<p class="an-hint">${text}</p>`;
  const style=`
#analysis{--line:#494952;--panel:#30303b;--muted:#c5c2c1;--gold:#ffce65;--mint:#8edca5;--sky:#81cbf4;--coral:#ff937a;color:#fff7df;font-size:14px;font-weight:600;line-height:1.38;letter-spacing:normal;container-type:inline-size;font-variant-numeric:tabular-nums}
#analysis *{box-sizing:border-box;min-width:0}
#analysis :is(h3,p){margin:0}
#analysis :is(strong,h3,summary,b){font-weight:800}
#analysis h3{font-size:16px;line-height:1.3;color:inherit}
#analysis :is(button,select,input){font:inherit;cursor:pointer;letter-spacing:inherit;box-shadow:none;text-transform:none;color:inherit;accent-color:var(--gold)}
#analysis :is(button,select){min-height:34px;height:auto;border-radius:8px;font-weight:800;background:#24242d;border:1px solid #565661;padding:5px 9px;max-width:100%}
#analysis option{background:#262630;color:#fff7df}
#analysis :is(button,select):hover{border-color:var(--gold)}
#analysis :focus-visible{outline:2px solid var(--sky);outline-offset:2px}
#analysis .an-bar,#analysis .an-head,#analysis .an-tabs,#analysis .an-labels,#analysis .an-line,#analysis .an-inset,#analysis .an-rule{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
#analysis .an-head{gap:7px}
#analysis .an-bar{margin-bottom:12px;gap:7px}
#analysis .an-tabs{background:#1b1b24;border-radius:10px;padding:4px;gap:3px}
#analysis [hidden]{display:none!important}
#analysis .an-det summary{cursor:pointer}
#analysis .an-tabs button{background:none;color:var(--muted);border:0;padding:6px 12px}
#analysis .an-tabs button:hover{color:var(--gold);background:#2c2c34}
#analysis .an-tabs button[aria-pressed=true]{background:var(--gold);color:#2c241a}
#analysis .an-period{margin-left:auto;color:var(--muted);font-size:13px;padding-right:4px}
#analysis .an-csv{display:flex;align-items:center;gap:6px}
#analysis .an-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#analysis .an-block{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:15px 17px;margin-bottom:12px;position:relative}
#analysis .an-columns .an-block{margin-bottom:0}
#analysis .an-content{display:flow-root;overflow-x:auto}
#analysis .an-title{color:#fff7df;font-size:16px}
#analysis select.an-title{padding:3px 9px}
#analysis .an-head label{display:flex;gap:7px;align-items:center;cursor:pointer;font-size:13px}
#analysis input[type=checkbox]{width:16px;height:16px;margin:0;padding:0}
#analysis .an-labels{gap:3px 21px;justify-content:flex-start;margin:10px 0 3px}
#analysis .an-labels span{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--muted)}
#analysis .an-labels b{color:#fff7df;font-size:16px}
#analysis i{display:inline-block;width:9px;height:9px;flex:none;border-radius:3px;background:var(--ink);margin-right:1px}
#analysis .an-line{gap:4px;line-height:1.3;font-size:14px}
#analysis .an-line span{color:var(--muted)}
#analysis .an-line strong{font-size:15px}
#analysis .an-line + .an-line{margin-top:5px}
#analysis .an-inset{font-size:13px;gap:7px;justify-content:flex-start;align-items:stretch}
#analysis .an-inset>div{display:flex;flex:1;background:#23232d;border-radius:8px;flex-direction:column;padding:7px 11px;color:var(--muted)}
#analysis .an-inset b{font-size:17px;color:#fff7df}
#analysis .an-gap{margin-top:11px}
#analysis .an-break{height:1px;background:var(--line);margin:10px 0}
#analysis .an-hint{color:var(--muted);font-size:13px;line-height:1.4;margin:8px 0 0;overflow-wrap:anywhere}
#analysis .an-hint:first-child{margin:0}
#analysis summary{cursor:pointer;color:#e6dbba;font-size:13px}
#analysis .an-plot{position:relative;outline-offset:3px;touch-action:pan-y;cursor:crosshair}
#analysis .an-plot>svg{display:block;width:100%;height:174px;overflow:visible}
#analysis .an-plot text{font:600 11px Nunito,system-ui,sans-serif;fill:var(--muted)}
#analysis .an-tip{position:absolute;top:2px;pointer-events:none;z-index:2;max-width:100%;padding:8px 11px;border-radius:8px;background:#1b1b24f7;border:1px solid #656572;box-shadow:0 4px 12px #0004;font-size:12px;line-height:1.5;white-space:nowrap}
#analysis .an-tip td{padding:0 4px;text-align:right}
#analysis .an-tip td:first-child{text-align:left}
#analysis .an-tip i{margin-right:6px}
#analysis table{font-size:13px;color:inherit;text-align:center;border-collapse:separate;border-spacing:0;width:100%;background:transparent}
#analysis :is(th,td){font-weight:600;background:none;padding:4px;border:0;color:inherit;text-align:center}
#analysis th{font-weight:800;color:var(--muted)}
#analysis .an-flow{display:flex;overflow:hidden;background:#1c1c26;border-radius:6px;height:17px}
#analysis .an-flow+ .an-flow{margin-top:4px;opacity:.68;height:11px}
#analysis .an-flow>span{border-right:1px solid #262630}
#analysis .an-flow>span:last-child{border:0}
#analysis .an-flowkey{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
#analysis .an-flowkey b{display:block;font-size:18px}
#analysis .an-flowkey span{font-size:13px}
#analysis .an-flowkey small{display:block;color:var(--muted);font-size:12px}
#analysis .an-mat{border-spacing:3px;table-layout:fixed}
#analysis .an-mat td{background:#25252e;border-radius:7px;font-weight:800;font-size:14px;padding:9px 3px;border:1px solid transparent;position:relative}
#analysis .an-mat td.an-best{border-color:var(--mint)}
#analysis .an-mat td.an-picked{background:#514430;border-color:var(--gold);box-shadow:0 0 0 1px inset var(--gold)}
#analysis .an-mat td.an-best:after{content:'';position:absolute;background:var(--mint);top:4px;right:4px;border-radius:50%;width:5px;height:5px}
#analysis .an-rules{margin-top:10px;max-height:320px;overflow:auto;scrollbar-width:thin;scrollbar-color:#686879 transparent}
#analysis .an-rule{font-size:12px;gap:5px;color:var(--muted)}
#analysis .an-rule b{color:var(--gold)}
#analysis .an-rule b.an-em{color:var(--mint)}
#analysis .an-description{font-size:14px;line-height:1.4;margin-top:4px;overflow-wrap:anywhere}
#analysis .an-pair{width:100%;margin-top:10px}
#analysis .an-funds{overflow-x:auto}
#analysis .an-funds table{margin-top:7px;min-width:0}
#analysis .an-funds td{border-top:1px solid var(--line)}
#analysis .an-funds :is(td,th):first-child{text-align:left}
#analysis .an-seed{color:var(--muted);overflow-wrap:anywhere}
#analysis .an-seed b{color:#fff7df}
@container (max-width:650px){
  #analysis .an-columns{grid-template-columns:1fr}
  #analysis .an-block{padding:12px}
  #analysis .an-flowkey{grid-template-columns:repeat(2,1fr)}
  #analysis .an-tabs{width:100%;justify-content:stretch}
  #analysis .an-tabs button{padding:6px 4px;flex:auto;font-size:13px}
  #analysis .an-period{margin-left:1px}
  #analysis .an-labels{gap:4px 13px}
  #analysis .an-tip{padding:5px 6px}
  #analysis .an-tip td{padding:0 2px}
  #analysis .an-mat td{font-size:13px}
  #analysis .an-inset>div{padding:7px}
}
@container (max-width:345px){
  #analysis .an-tabs button{font-size:11px}
  #analysis .an-tabs{gap:1px;padding:2px}
  #analysis .an-block{padding:10px}
  #analysis .an-funds :is(th,td){font-size:11px;padding:4px 2px}
  #analysis .an-funds table{table-layout:fixed}
  #analysis .an-funds th{overflow-wrap:anywhere}
  #analysis .an-inset{gap:4px}
  #analysis .an-inset>div{font-size:11px;padding:6px;overflow-wrap:anywhere}
  #analysis .an-mat{border-spacing:2px}
  #analysis .an-mat td{font-size:11px}
}
`;

  const sand='#e8c48a',teal='#5ce0c6',rose='#ff8fb1',olive='#b8d86a';
  const TK=['kw','ks','pw','ps','hw','hs','lw','ls'];
  const toolsOf=b=>TK.reduce((v,k)=>v+(b?.[k]||0),0);
  const channels=[
    ['own','Retenção',gold,t=>t.flows.own],['gift','Dádivas',mint,t=>t.flows.gift],
    ['common','Fundos',sky,t=>t.flows.common],['raid','Apropriação',coral,t=>t.flows.raid],
    ['trade','Troca',teal,t=>t.flows.trade||0],['teach','Ensino pago',lilac,t=>t.flows.teach||0],['credit','Crédito',sand,t=>t.flows.credit||0],
    ['rent','Renda de uso',rose,t=>t.flows.rent||0],['tribute','Tributo',lilac,t=>t.flows.tribute||0],
    ['wage','Remuneração',mint,t=>t.flows.wage||0],['work','Produto contratado',sky,t=>t.flows.work||0],
    ['forced','Extração forçada',coral,t=>t.flows.forced||0],['repay','Retribuição',gold,t=>t.flows.repay||0],
    ['compensation','Compensação',sand,t=>t.flows.compensation||0]
  ];
  const indicators=[
    ['Estoques','Soma dos bens nas mãos dos agentes, nas cavernas e nos fundos. As árvores ficam fora da conta.',[
      ['Comida',coral,x=>x.food??x.fruit],['Madeira',gold,x=>x.wood],['Pedra',lilac,x=>x.stone||0],['Ferramentas',sky,x=>x.tools]]],
    ['Produção','Bens produzidos por minuto, antes de qualquer transferência.',[
      ['Frutas',coral,x=>x.produced.f],['Grãos',olive,x=>x.produced.g||0],['Carne',rose,x=>x.produced.m||0],['Madeira',gold,x=>x.produced.w],['Pedra',lilac,x=>x.produced.s||0],['Ferramentas',sky,x=>toolsOf(x.produced)]]],
    ['Alimentação','A necessidade inclui o custo de exercer trabalho. Frutas e carne perecem mais rápido que grãos.',[
      ['Comida obtida',coral,x=>x.foodProduced??x.produced.f],['Consumo',mint,x=>x.consumed],['Necessidade',gold,x=>x.need],['Perdas',lilac,x=>x.spoiled]]],
    ['Trabalho','Horas de trabalho acumuladas pelos agentes em cada minuto simulado. A guarda consome parte das horas trabalhadas.',[
      ['Capacidade',sky,x=>x.gross],['Uso',gold,x=>x.labor],['Guarda',mint,x=>x.guarding]]],
    ['Energia','Média da energia individual, numa escala de 0 a 100.',[['Energia',mint,x=>x.energy]],100],
    ['Concentração','O Gini compara os bens em mãos e nas cavernas. Zero indica igualdade. Quanto mais perto de 1, maior a concentração.',[
      ['Índice de Gini',gold,x=>x.gini]],1],
    ['Circulação','Bens movimentados por minuto em cada canal.',channels.map(c=>c.slice(1))],
    ['Fundos comuns','Entradas e retiradas autorizadas nos fundos, em unidades físicas.',[
      ['Depósitos',mint,x=>x.deposits],['Retiradas',sky,x=>x.flows.common]]],
    ['Acordos','Pactos ativos no instante medido e obrigações acionadas e atendidas no último minuto.',[
      ['Pactos',gold,x=>x.pacts],['Exigidos',sky,x=>x.due],['Cumpridos',mint,x=>x.honored]]],
    ['Regras sociais','As regras emergentes são as normas que se difundiram entre os agentes e ainda estão em vigor.',[
      ['Regras vigentes',gold,x=>x.rules],['Emergentes',mint,x=>x.emergent]]],
    ['Jogos de Nash','Jogos locais resolvidos por minuto. Simultâneos quando os dois decidem ao mesmo tempo; sequenciais quando um já agiu e o outro responde.',[
      ['Jogos',sky,x=>x.games],['Equilíbrios mistos',lilac,x=>x.mixed],['Sequenciais',gold,x=>x.sequential||0]]],
    ['Terra e animais','Lotes plantados e cercados, e animais domesticados no fim de cada minuto.',[
      ['Plantações',olive,x=>x.crops||0],['Lotes cercados',gold,x=>x.fenced||0],['Cabras domesticadas',mint,x=>x.domestic||0]]],
    ['Troca e crédito','Trocas imediatas, marcas de crédito emitidas, em circulação e honradas, e calotes.',[
      ['Trocas',teal,x=>x.swaps||0],['Marcas emitidas',sand,x=>x.issued||0],['Marcas em circulação',gold,x=>x.tokens||0],['Honradas',mint,x=>x.redeemed||0],['Calotes',coral,x=>x.defaults||0]]],
    ['Propriedade','Objetos reivindicados e objetos cuja reivindicação é respeitada por outros, ou seja, propriedade reconhecida.',[
      ['Reivindicados',sky,x=>x.claimed||0],['Propriedades',gold,x=>x.properties||0],['Violações',coral,x=>x.violations||0]]],
    ['Grupos e status','Grupos com três ou mais membros, formados pelos laços de cooperação. O Gini de status mede a desigualdade de prestígio.',[
      ['Grupos',sky,x=>x.groups||0],['Gini de status (×10)',gold,x=>(x.statusGini||0)*10],['Punições',coral,x=>x.punish||0]]],
    ['Ação coletiva','Número de agentes que participaram de uma coleta em grupo.',[['Participantes',mint,x=>x.collectors]]],
    ['Conflitos','Tentativas individuais de apropriação, inclusive as que falharam.',[['Tentativas',coral,x=>x.raids]]],
    ['População','Habitantes vivos e crianças no fim de cada minuto, e nascimentos e mortes no minuto. Um ano dura 2 minutos.',[
      ['Habitantes',sky,x=>x.population||0],['Crianças',mint,x=>x.children||0],['Grávidas',rose,x=>x.pregnant||0],['Nascimentos',gold,x=>x.births||0],['Mortes',coral,x=>x.deaths||0]]],
    ['Uniões e controle reprodutivo','Promessas de exclusividade feitas por mulheres e por homens, e pessoas vigiadas por parceiros. O índice de controle é a parcela de mulheres adultas sob exclusividade não recíproca ou vigilância.',[
      ['Uniões',sky,x=>x.unions||0],['Exclusividade de mulheres',rose,x=>x.exclusiveF||0],['Exclusividade de homens',teal,x=>x.exclusiveM||0],['Controle sobre mulheres (×10)',coral,x=>(x.control||0)*10],['Controle sobre homens (×10)',lilac,x=>(x.controlM||0)*10]]],
    ['Cultura','Diversidade: diferença média de costumes entre duas pessoas. Estranhamento: a parte da diferença que a abertura de cada um não tolera. Satisfação média de 0 a 100 (÷10).',[
      ['Diversidade (×10)',lilac,x=>(x.cultDiv||0)*10],['Estranhamento (×10)',coral,x=>(x.estr||0)*10],['Satisfação (÷10)',gold,x=>(x.sat||0)/10],['Encontros evitados',sky,x=>x.estrBoycott||0]]],
    ['Rituais e fogo','Oferendas de conchas em reunião, bens queimados como oferenda, incêndios iniciados e árvores queimadas no minuto.',[
      ['Rituais',gold,x=>x.rituals||0],['Bens queimados',rose,x=>x.burned||0],['Incêndios',coral,x=>x.fires||0],['Árvores queimadas',lilac,x=>x.treesBurned||0]]],
    ['Fundos e abrigos','Fundos já construídos pelos habitantes e pessoas dormindo em abrigos coletivos.',[
      ['Fundos construídos',gold,x=>x.fundsBuilt||0],['Dormindo em abrigo coletivo',sky,x=>x.sheltered||0]]],
    ['Grupos e votações','Grupos, pactos que envolvem grupos inteiros, votações no minuto e fusões ou divisões de grupos.',[
      ['Grupos',sky,x=>x.groups||0],['Pactos de grupo',gold,x=>x.groupPacts||0],['Votações',mint,x=>x.votes||0],['Fusões',lilac,x=>x.merges||0],['Divisões',coral,x=>x.splits||0]]],
    ['Especialização','Quanto do trabalho de cada adulto se concentra na sua atividade principal (média, ×10). A prática aumenta a produtividade naquela atividade.',[
      ['Especialização (×10)',gold,x=>(x.specialization||0)*10]]]
  ];
  // Vida e cultura: demografia, grupos com seus costumes e regras, reprodução e mortes.
  function life(s){
    const L=s.agents,h=history(s),last=s.stats;
    const causes={};for(const a of s.all)if(a.dead)causes[a.cause]=(causes[a.cause]||0)+1;
    const causeName={fome:'fome',velhice:'velhice',lobo:'lobos',conflito:'conflitos',fogo:'fogo',parto:'parto','caça':'caça'};
    const births=h.reduce((v,x)=>v+(x.births||0),0);
    const ages=[[0,5],[5,15],[15,30],[30,45],[45,200]].map(([a,b])=>[a,b,L.filter(x=>x.age>=a&&x.age<b).length]);
    const col=['#ffcf67','#7fd6ff','#ff8fb1','#a4f07a','#c6a2ff','#ffa45c','#5ce0c6','#f0f07a'];
    const traits=Life.TRAITS;
    const bar=v=>`<span style="display:inline-block;width:38px;height:6px;border-radius:3px;background:#ffffff19;vertical-align:middle"><span style="display:block;height:100%;width:${Math.round(v*100)}%;background:${gold};border-radius:3px"></span></span>`;
    const groups=(s.groups||[]).map(g=>{
      const rules=s.rules.filter(r=>r.scope===g.id).map(r=>r.label);
      return `<tr><td>${dot(col[g.id%8])}${safe(g.name)}${g.initial?' <small>(inicial)</small>':''}</td><td>${g.members.length}</td><td>${safe(s.all[g.leader]?.name||'–')}</td>
        <td>${(g.cul||[]).map((v,i)=>`<span title="${traits[i]}">${bar(v)}</span>`).join(' ')}</td><td style="font-size:11px">${rules.length?rules.map(safe).join('<br>'):'–'}</td></tr>`;
    }).join('');
    const women=L.filter(a=>a.adult&&a.sex==='f'),men=L.filter(a=>a.adult&&a.sex==='m');
    const kidsPer=list=>list.length?n(list.reduce((v,a)=>v+a.kids.length,0)/list.length,1):'–';
    const repro=s.rules.filter(r=>['exclusive','endogamy','care'].includes(r.kind));
    return `<div class="an-inset">
      <div>Habitantes<b>${L.length}</b></div><div>Crianças<b>${L.filter(a=>!a.adult).length}</b></div>
      <div>Nascimentos<b>${births}</b></div><div>Mortes<b>${s.all.filter(a=>a.dead).length}</b></div>
      <div>Dia<b>${Life.day(s)} · ${Life.period(s)}</b></div></div>
      <div class="an-columns an-gap"><div class="an-block"><h3>Idades</h3><div class="an-gap">
        ${ages.map(([a,b,c])=>row(b>100?a+' anos ou mais':a+' a '+(b-1)+' anos',c)).join('')}</div>
        <div class="an-break"></div><h3>Causas de morte</h3><div class="an-gap">
        ${Object.keys(causes).length?Object.entries(causes).sort((a,b)=>b[1]-a[1]).map(([k,v])=>row(causeName[k]||k,v)).join(''):help('Ninguém morreu ainda.')}</div>
      </div><div class="an-block"><h3>Reprodução</h3><div class="an-gap">
        ${row('Mulheres / homens adultos',women.length+' / '+men.length)}
        ${row('Filhos por mulher / por homem',kidsPer(women)+' / '+kidsPer(men))}
        ${row('Uniões exclusivas ativas',last.unions||0)}
        ${row('Exclusividade prometida por mulheres / homens',(last.exclusiveF||0)+' / '+(last.exclusiveM||0))}
        ${row('Pessoas vigiadas: mulheres / homens',(last.guardedF||0)+' / '+(last.guardedM||0))}
        ${row('Controle sobre mulheres / homens',pct(last.control||0)+' / '+pct(last.controlM||0),(last.control||0)>(last.controlM||0)+.1?coral:mint)}</div>
        ${repro.length?help('Normas sobre uniões em vigor: '+repro.map(r=>safe(Social.ruleText(s,r))).join('; ')+'.'):''}
        ${help('Nenhuma regra fixa quem controla quem. A gravidez reduz a produtividade e só os homens têm incerteza sobre quem são seus filhos; por isso a exclusividade e o sustento valem coisas diferentes para cada lado, e as barganhas, normas e grupos decidem o resto.')}
      </div></div>
      <div class="an-block an-gap"><h3>Grupos, costumes e regras próprias</h3>
        ${groups?`<div class="an-funds"><table><thead><tr><th>Grupo</th><th>Membros</th><th>Liderança</th><th title="${traits.join(' · ')}">Costumes (${traits.join(' · ')})</th><th>Regras do grupo</th></tr></thead><tbody>${groups}</tbody></table></div>`:help('Ainda não há grupos com três ou mais membros.')}
        ${help('Os grupos nascem dos laços (pactos, trocas, rituais, construção comum), enfraquecidos pelo estranhamento cultural. Costumes parecidos facilitam laços; laços aproximam costumes. Grupos podem se fundir, se dividir ou se dissolver, levando suas regras junto.')}
      </div>`;
  }
  const history=s=>s?.history?.length?s.history:(s?.stats?[s.stats]:[]);
  const latest=arr=>arr[arr.length-1];
  const findTick=(arr,tick)=>{
    let i=tick-arr[0].tick;
    if(arr[i]?.tick===tick)return arr[i];
    return null;
  };
  const units=(name,v)=>name==='Índice de Gini'?n(v,3):n(v);
  function plot(root,series,cur,prev,maxY){
    const table=[cur,prev].filter(a=>a.length),minTick=Math.min(...table.map(a=>a[0].tick)),maxTick=Math.max(...table.map(a=>latest(a).tick));
    const width=Math.floor(root.clientWidth);
    if(!width)return;
    let high=0;
    for(const arr of table)for(const rec of arr)for(const [, ,value] of series)high=Math.max(high,value(rec)||0);
    const mag=10**Math.floor(Math.log10(high/4||1));
    high=maxY||Math.max(1,Math.ceil(high/(mag*2))*mag*2);
    const label=v=>v>=1e4?n(v/1e3)+' mil':n(v,2);
    const l=label(high).length*7+15,r=width-16,top=13,bottom=148;
    const X=t=>minTick===maxTick?(l+r)/2:l+(r-l)*(t-minTick)/(maxTick-minTick);
    const Y=v=>bottom-(bottom-top)*(v||0)/high;
    let svg='';
    for(let j=0;j<=4;j++){
      const v=high*j/4,y=Y(v);
      svg+=`<line x1="${l}" x2="${r}" y1="${y}" y2="${y}" stroke="#4c4c56" ${j?'stroke-dasharray="3 4"':''}/><text x="${l-8}" y="${y+4}" text-anchor="end">${label(v)}</text>`;
    }
    const span=maxTick-minTick;
    const dx=Math.max(1,span*85/Math.max(1,r-l));
    const order=10**Math.floor(Math.log10(dx));
    const step=[1,2,2.5,5,10].map(d=>Math.ceil(d*order)).find(d=>d>=dx);
    const labels=[minTick];
    for(let t=Math.ceil((minTick+1)/step)*step;t<maxTick;t+=step)
      if(X(t)-X(minTick)>=56&&X(maxTick)-X(t)>=86)labels.push(t);
    if(span)labels.push(maxTick);
    for(const t of labels)
      svg+=`<text x="${X(t)}" y="167" text-anchor="${span&&t===maxTick?'end':'middle'}">${minute(t)}</text>`;
    for(let k=table.length-1;k>=0;k--)for(const [,color,val] of series){
      const arr=table[k];
      // Conserva os extremos locais quando há mais amostras que pixels.
      const stride=Math.max(1,Math.floor(arr.length/Math.max(1,r-l)));
      let d='';
      for(let j=0;j<arr.length;j+=stride){
        let lo=j,hi=j;
        for(let a=j+1;a<j+stride&&a<arr.length;a++){
          if(val(arr[a])<val(arr[lo]))lo=a;
          if(val(arr[a])>val(arr[hi]))hi=a;
        }
        for(const idx of lo===hi?[lo]:[Math.min(lo,hi),Math.max(lo,hi)]){
          const p=arr[idx]; d+=(d?'L':'M')+X(p.tick).toFixed(2)+' '+Y(val(p)).toFixed(2);
        }
      }
      const last=latest(arr),x=X(last.tick),y=Y(val(last));
      d+='L'+x+' '+y;
      if(!k&&arr.length>1&&series.length===1)svg+=`<path d="${d}V${bottom}H${X(arr[0].tick)}Z" fill="${color}" opacity=".08"/>`;
      svg+=`<path d="${d}" ${k?'opacity=".68" stroke-dasharray="4 5"':''} fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="3.5" stroke="${color}" stroke-width="1.7" fill="${k?'#30303b':color}"/>`;
    }
    root.innerHTML=`<svg viewBox="0 0 ${width} 174" aria-hidden="true">${svg}<g data-read></g></svg><div role="status" class="an-tip" hidden></div>`;
    const marker=root.querySelector('[data-read]'),tip=root.querySelector('.an-tip');
    let tick=latest(cur).tick;
    function read(t){
      tick=Math.min(maxTick,Math.max(minTick,t));
      const arr=table.map(list=>findTick(list,tick)),x=X(tick);
      marker.innerHTML=`<line x1="${x}" x2="${x}" y1="${top}" y2="${bottom}" stroke="#d4cab4" stroke-dasharray="3 2"/>`+
        series.map(([,color,val])=>arr.map((v,k)=>v?`<circle cx="${x}" cy="${Y(val(v))}" r="4" stroke="${color}" stroke-width="2" fill="${k?'#30303b':color}"/>`:'').join('')).join('');
      tip.innerHTML=`<table><thead><tr><th>${minute(tick)}</th><th>Atual</th>${prev.length?'<th>Anterior</th>':''}</tr></thead><tbody>`+
        series.map(([name,col,val])=>`<tr><td>${dot(col)}${name}</td>${arr.map(v=>`<td>${v?units(name,val(v)):'–'}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
      tip.hidden=false;
      tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,x+tip.offsetWidth+14>width?x-tip.offsetWidth-14:x+14))+'px';
    }
    root.onpointermove=root.onpointerdown=e=>read(Math.round(minTick+(e.clientX-root.getBoundingClientRect().left-l)/(r-l)*(maxTick-minTick)));
    root.onpointerleave=root.onblur=()=>{marker.innerHTML='';tip.hidden=true};
    root.onfocus=()=>read(tick);
    root.onkeydown=e=>{
      const key=e.key;
      if(key==='ArrowLeft'||key==='ArrowRight'||key==='Home'||key==='End'){
        e.preventDefault();e.stopPropagation();
        read(key==='Home'?minTick:key==='End'?maxTick:tick+(key==='ArrowLeft'?-1:1));
      }
    };
  }

  function economy(s){
    const a=s.stats;
    if(!a.tick)return `<div class="an-block"><h3>Primeira medição em 1 min</h3>
      ${help('O gráfico mostra o estado inicial. A cada minuto simulado, o painel soma as horas trabalhadas e os fluxos de bens e registra os estoques. A 1×, isso leva seis segundos reais.')}
    </div>`;
    const delta=(a.balance>.049?'+':'')+n(a.balance);
    return `<div class="an-columns"><div class="an-block">
      <h3>Comida · ${minute(a.tick-1)} a ${minute(a.tick)}</h3><div class="an-gap">
      ${row('Obtida (frutas, grãos, carne)',n(a.foodProduced??a.produced.f))}
      ${row('Consumo / necessidade',n(a.consumed)+' / '+n(a.need))}
      ${row('Perdas por deterioração',n(a.spoiled))}
      <div class="an-break"></div>${row('Variação do estoque',delta,a.balance>=0?mint:coral)}
    </div></div><div class="an-block">
      <h3>Horas de trabalho</h3><div class="an-gap">
      ${row('Capacidade bruta',n(a.gross)+' h')}
      ${row('Trabalho realizado',n(a.labor)+' h')}
      ${row('Tempo dedicado à guarda',n(a.guarding)+' h')}
      <div class="an-break"></div>${row('Excedente potencial',n(a.surplus)+' h',gold)}
    </div></div></div>
    <details class="an-gap"><summary>Como ler os saldos</summary>
    ${help('O excedente potencial equivale a '+pct(1-(s.cfg.rho??.62))+' da capacidade de trabalho após o custo teórico de reprodução. Por hipótese, ele é positivo mesmo quando o saldo de frutas cai.')}
    ${help('Nesse minuto, os agentes usaram '+n(a.inputW,2)+' de madeira na fabricação e gastaram '+n(a.wearK,2)+' em ferramentas. O maior erro absoluto no balanço dos três estoques foi '+(a.error<1e-6?'inferior a 0,000001':n(a.error,3))+' unidade.')}
    </details>`;
  }

  function distribution(cur,prev,windowSize){
    const lists=[cur,prev].filter(v=>v.length),to=Math.min(...lists.map(v=>latest(v).tick));
    const from=Math.max(...lists.map(v=>v[0].tick),windowSize?to-windowSize+1:0);
    const totals=lists.map(list=>{
      const bins=channels.map(()=>0);
      for(const rec of list){
        if(rec.tick<from||rec.tick>to)continue;
        channels.forEach((c,i)=>bins[i]+=c[3](rec));
      }
      const all=bins.reduce((v,x)=>v+x,0);
      return {all,bins,shares:bins.map(v=>all?v/all:0)};
    });
    const when=minute(from-1)+' a '+minute(to);
    return `<div class="an-block" style="margin-bottom:0">
    <div class="an-head"><h3>Fluxos por destino</h3>
    <select aria-label="Janela dos fluxos" data-window>${options([[0,'Desde o início'],[20,'Últimos 20 min'],[1,'Último minuto']],windowSize)}</select></div>
    ${!to||from>to?help(prev.length?'Para comparar os fluxos, ambas as simulações precisam ter pelo menos um minuto completo.':'Os fluxos aparecerão com a primeira medição, em 1 min simulado.'): `
    <div class="an-gap">
      ${totals.map(t=>`<div class="an-flow">${t.shares.map((share,i)=>share?`<span style="background:${channels[i][2]};width:${share*100}%" title="${channels[i][1]} · ${n(t.bins[i],2)}"></span>`:'').join('')}</div>`).join('')}
    </div><div class="an-flowkey">
    ${channels.map(([,name,col],i)=>`<div><span>${dot(col)} ${name}</span>
      <b>${totals[0].all?pct(totals[0].shares[i],1):'–'}</b>
      <small>${prev.length?'Anterior · '+(totals[1].all?pct(totals[1].shares[i],1):'–'):n(totals[0].bins[i])+' un.'}</small></div>`).join('')}
    </div>
    ${help(when+' · '+n(totals[0].all)+' unidades'+(prev.length?' na simulação atual e '+n(totals[1].all)+' na anterior, na mesma janela. A faixa de baixo representa a anterior.':'.'))}`}
    <details class="an-gap"><summary>O que entra em cada canal</summary>
    ${help('Retenção é a produção que o agente manteve. Dádivas são entregas sem contrapartida imediata (socorro, partilha). Fundos contam retiradas autorizadas. Apropriação conta bens obtidos por conflito. Troca é o que passou de mão em troca imediata. Crédito é o que foi entregue contra uma marca, ou pago no resgate dela. Renda de uso é a parte repassada a quem reivindica o recurso usado. Tributo é o que foi entregue a um terceiro, como a liderança de um grupo. Somamos quantidades físicas de bens diferentes, sem preços. Um bem pode circular mais de uma vez.')}
    </details></div>`;
  }

  function matrix(s,pact,signing=!!(pact.sign&&(pact.game===pact.sign||!pact.game))){
    const a=safe(pact.ga!=null?Social.sideName(s,pact,'a'):s.all[pact.a].name),b=safe(pact.gb!=null?Social.sideName(s,pact,'b'):s.all[pact.b].name),g=signing?pact.sign:pact.game;
    if(!g)return help('Este pacto ainda não foi avaliado.');
    const active=signing?[true,true]:[pact.activeA!==false,pact.activeB!==false];
    const yes=signing?'aceita':'cumpre',no=signing?'recusa':'rompe';
    const payoff=(value,i,agent)=>`<span style="color:${agent?sky:gold}" title="Utilidade ${agent?'B':'A'} no cenário ${i+1}">${n(value,2)}</span>`;
    const cell=i=>`<td class="${i===g.choice?'an-picked':''} ${g.pure.includes(i)?'an-best':''}">${g.matrix[i].map((v,z)=>payoff(v,i,z)).join(' · ')}</td>`;
    function decision(i){
      if(!active[i])return 'resposta estimada';
      return (i?g.b:g.a)?yes:no;
    }
    return `<p class="an-hint">Desde ${minute(pact.since)} · Avaliação em ${minute(signing?pact.since:pact.round)}</p>
      <div class="an-description">${safe(pact.label)}</div>
      <div class="an-gap an-head"><strong>Etapa do pacto</strong>
      ${pact.game&&pact.game!==pact.sign?`<select aria-label="Etapa do pacto" data-stage>${options([[0,'Adesão'],[1,'Cumprimento']],signing?0:1)}</select>`:'<strong>Adesão</strong>'}</div>
      ${signing?help('Os dois precisavam aceitar para o pacto entrar em vigor.') : ''}
      <div class="an-break"></div>
      <div class="an-line"><strong style="color:${gold}">A · ${a}</strong><strong style="color:${sky}">B · ${b}</strong></div>
      ${g.sequential?help('Jogo sequencial: '+(g.first==='B'?'B':'A')+' já havia cumprido. Quem responde escolhe por indução retroativa, pesando o ganho imediato da traição contra a perda de reputação e de laços.'):''}
      <table class="an-mat" aria-label="Jogo, com utilidades de A e de B">
      <thead><tr><th>A × B</th><th>B ${yes}</th><th>B ${no}</th></tr></thead>
      <tbody><tr><th>A ${yes}</th>${cell(0)}${cell(1)}</tr><tr><th>A ${no}</th>${cell(2)}${cell(3)}</tr></tbody></table>
      ${help('Cada par mostra a utilidade de A e de B. O contorno dourado marca o resultado e um ponto verde indica equilíbrio puro de Nash.')}
      <div class="an-gap"><strong>${!active.some(Boolean)?'Condições inativas':g.sequential?'Equilíbrio perfeito em subjogos':g.mixed?'Equilíbrio misto de Nash':'Equilíbrio puro de Nash'}</strong></div>
      ${help('A · '+decision(0)+' &nbsp; B · '+decision(1))}
      ${g.mixed?help('Chance de cumprir no equilíbrio misto de Nash — A '+pct(g.p,1)+', B '+pct(g.q,1)+'. A célula destacada mostra o sorteio realizado.') : ''}
      ${active.every(Boolean)?'':help('A resposta do parceiro é condicional. A estimativa considera a produção recente, as reservas e o tempo disponível.')}
      <details class="an-gap"><summary>Como o jogo é resolvido</summary>
      ${help('Cada pacto é avaliado no seu próprio ritmo. A matriz representa uma decisão simultânea entre os parceiros. No equilíbrio puro, nenhum deles ganha ao mudar sozinho de estratégia. Havendo empate, o modelo prioriza o produto das perdas por desvio individual e depois a soma das utilidades.')}
      ${help('Sem equilíbrio puro, o modelo calcula as probabilidades que tornam o parceiro indiferente e sorteia as ações. A decisão é local e usa os valores sem arredondamento. Cumprir significa comprometer a fração combinada, sujeita à disponibilidade de bens e tempo.')}
      </details>`;
  }
  function institutions(s){
    const stats=s.stats, names=s.all.map(a=>a.name);
    const rules=s.rules.slice().sort((a,b)=>b.since-a.since);
    const mutual=s.pacts.filter(p=>!p.misunderstood);
    const pairs=s.pacts.map((p,i)=>[p,i]).filter(([p])=>!p.misunderstood).map(([p,i])=>[i,Social.sideName(s,p,'a')+' e '+Social.sideName(s,p,'b')+(p.game?.mixed?' · misto':(!p.activeA&&!p.activeB?' · adesão':'')),Number(!!p.activeA)+Number(!!p.activeB)]).sort((a,b)=>b[2]-a[2]);
    return `<div class="an-inset">
      <div>Pactos mútuos ativos<b>${n(mutual.length)}</b></div>
      <div>Regras vigentes<b>${n(rules.length)}</b></div>
      <div title="Obrigações atendidas entre as acionadas no último minuto completo">Cumprimento<b>${stats.due?pct(stats.honored/stats.due):'–'}</b></div>
      </div>
      <div class="an-columns an-gap"><div class="an-block">
      <h3>Decisão por pacto</h3>
      ${mutual.length?`<select class="an-pair" data-pair aria-label="Ver pacto">${options(pairs,pairs[0][0])}</select>
        <div data-game>${matrix(s,s.pacts[pairs[0][0]])}</div>`:help('Nenhum pacto está ativo. Os agentes podem propor novos compromissos ao se encontrarem.')}
      </div><div class="an-block">
      <h3>Regras sociais</h3>
      ${rules.length?`<div class="an-rules">${rules.map(r=>`
        <div class="an-rule"><b class="${r.emergent?'an-em':''}">${r.emergent?'Emergente · '+minute(r.since):'Inicial'}</b><span>${r.due?pct(r.support)+' de adesão':'Sem aplicação'}</span></div>
        <div class="an-description">${safe(Social.ruleText(s,r))}</div>`).join('<div class="an-break"></div>')}</div>
        <div class="an-break"></div>${help('A adesão mede o cumprimento recente das obrigações acionadas pela regra.')}`:help('Não há regras vigentes.'+(s.cfg.evolve?' Os pactos podem dar origem a regras coletivas.':' A emergência de regras está desativada.'))}
      <div class="an-break"></div>
      ${stats.tick?`<h3>${minute(stats.tick-1)} a ${minute(stats.tick)}</h3><div class="an-gap">
      ${row('Obrigações atendidas',n(stats.honored)+' / '+n(stats.due))}
      ${row('Jogos simultâneos',n(stats.games))}
      ${row('Equilíbrios mistos',n(stats.mixed))}</div>`:help('A taxa de cumprimento será registrada ao fechar o primeiro minuto simulado.')}
      ${help('Os pactos são avaliados de forma assíncrona. Cada dupla decide quando as condições do seu acordo se aplicam.')}
      </div></div>
      <div class="an-block an-gap"><h3>Fundos comuns</h3>
      <div class="an-funds"><table><thead><tr><th>Fundo</th><th>Nível</th><th>Comida</th><th>Madeira</th><th>Pedra</th><th title="Ferramentas" aria-label="Ferramentas">Ferram.</th><th>Limite</th><th>Mínimo</th></tr></thead>
      <tbody>${s.world.funds.map(f=>`<tr><td>${n(f.id+1)}</td><td>${f.level??0}</td><td>${n(f.stock.f+(f.stock.g||0)+(f.stock.m||0))}</td><td>${n(f.stock.w)}</td><td>${n(f.stock.s||0)}</td><td>${n(toolsOf(f.stock))}</td><td>${pct(f.quota.cap)}</td><td>${pct(f.quota.min)}</td></tr>`).join('')}</tbody></table></div>
      ${help('O limite de cada agente vale para o último minuto, por bem. Incide sobre o estoque atual somado às retiradas desse agente nesse intervalo. O mínimo é a parcela da produção recente do bem que ele deve ter entregado ao fundo para sacar.')}
      </div>`;
  }


  // ---------- Técnica e ecologia ----------
  function ecology(s){
    const st=s.stats,T=s.tech,P=st.ecoParts||{};
    const deps={};for(const d of s.world.deposits||[]){const k=Nature.DEPOSITS[d.res]?.name||d.res;deps[k]??={n:0,ok:0,low:0,gone:0,st:0};const x=deps[k];x.n++;x.st+=d.stock/d.max;if(d.stock<=d.max*.015)x.gone++;else if(d.stock<d.max*.35)x.low++;else x.ok++}
    const trees=s.world.trees,alive=trees.filter(t=>!t.removed).length,planted=trees.filter(t=>t.planter!=null&&!t.removed).length;
    const devs={};for(const d of T?.devices||[])if(!d.dead)devs[d.type]=(devs[d.type]||0)+1;
    const goods=Object.entries(s.econ.GOODS).filter(([,g])=>g?.derived).map(([key,g])=>({...g,key}));
    const holders=k=>s.agents.filter(a=>(a.stock[k]||0)+(a.cave.stock[k]||0)>.05).length;
    return `<div class="an-inset">
      <div title="Média de árvores, depósitos vivos, fauna e solo em relação ao estado inicial">Índice ecológico<b>${pct(st.eco||0)}</b></div>
      <div>Invenções<b>${n(T?.stats.inventions||0)}</b></div>
      <div>Técnicas ensinadas<b>${n(T?.stats.diffused||0)}</b></div>
      <div>Técnicas perdidas<b>${n(T?.stats.lost||0)}</b></div></div>
      <div class="an-columns an-gap"><div class="an-block"><h3>Ecologia</h3>
        ${row('Árvores de pé',alive+' / '+trees.length)}${row('Plantadas por alguém',planted)}
        ${row('Árvores',pct(P.trees||0))}${row('Depósitos vivos',pct(P.dep||0))}${row('Fauna',pct(P.wild||0))}${row('Solo',pct(P.soil||0))}
        ${row('Energia captada no último minuto',n(st.energyIn||0,1))}${row('Energia dissipada (podridão, desgaste)',n(st.dissipated||0,1))}${row('Ordem acumulada (estoques e estruturas)',n(st.order||0,1))}
        ${help('As árvores derrubadas ou queimadas não voltam sozinhas: só replantando. Recursos vivos (cardumes, juncais, trigais) se renovam conforme o que resta; abaixo de um limiar a reprodução falha (efeito Allee) e eles podem colapsar. A produção concentra energia em estoques e estruturas; podridão, desgaste e fogo a dissipam.')}
        <h3 style="margin-top:10px">Depósitos</h3>
        <table><thead><tr><th>Recurso</th><th>Bons</th><th>Baixos</th><th>Esgotados</th><th>Média</th></tr></thead><tbody>${Object.entries(deps).map(([k,x])=>`<tr><td>${safe(k)}</td><td>${x.ok}</td><td>${x.low}</td><td>${x.gone}</td><td>${pct(x.st/x.n)}</td></tr>`).join('')}</tbody></table>
      </div><div class="an-block"><h3>Bens criados pela combinação de recursos</h3>
        ${goods.length?'<div class="an-gap">'+goods.map(g=>row(safe(g.name),holders(g.key)+' com estoque')).join('')+'</div>':help('Ainda ninguém combinou recursos de um jeito novo.')}
        <h3 style="margin-top:10px">Instalações</h3>
        ${Object.keys(devs).length?Object.entries(devs).map(([k,v])=>row(safe(Technic.DEVICES[k]?.name||k),v)).join(''):help('Nenhuma armadilha, jiqui, forno, celeiro, canal ou moquém instalado.')}
        <h3 style="margin-top:10px">Últimas descobertas</h3>
        ${(T?.log||[]).slice(-10).reverse().map(x=>`<div class="an-description">${minute(x.frame/120)} · ${safe(s.all[x.who]?.name||'?')} · ${safe(x.name)}</div>`).join('')||help('Nenhuma ainda.')}
        ${help('Cada bem é um vetor de propriedades (energia, dureza, durabilidade, afiação...). Operações como secar, moer, cozinhar ou trançar transformam essas propriedades, e o uso de cada bem é deduzido delas. Nada está numa lista prévia de receitas. Quem conhece uma técnica a ensina, vende ou guarda em segredo. Se todos os que a sabem morrem, ela se perde.')}
      </div></div>`;
  }
  // ---------- Governança, conflito e assentamentos ----------
  function polity(s){
    const P=s.pol;if(!P)return help('Instituições indisponíveis.');
    const modeName={chefe:'chefe',conselho:'conselho',assembleia:'assembleia',consenso:'consenso',ninguem:'ninguém decide'};
    const domName={guerra:'guerra',fala:'falar pelo grupo',partilha:'partilha',juizo:'julgar',rito:'ritos',oficio:'ofícios'};
    const gov=(s.groups||[]).map(g=>`<tr><td>${safe(g.name)}</td>${Object.keys(domName).map(d=>{const x=g.gov?.[d];return `<td title="${x?.holders?.map(i=>s.all[i]?.name).join(', ')||''}">${x?modeName[x.mode]:'–'}</td>`}).join('')}</tr>`).join('');
    const wars=P.wars.filter(w=>!w.over).map(w=>row(safe(Social.groupName(s,w.a))+' × '+safe(Social.groupName(s,w.b)),'mortes '+w.loss.a+' / '+w.loss.b));
    const fights=(s.events||[]).filter(e=>e.type==='attack').slice(-6).reverse();
    return `<div class="an-inset">
      <div>Guerras em curso<b>${n(P.wars.filter(w=>!w.over).length)}</b></div>
      <div title="Desde o início: agressões (mortes)">Agressões<b>${n(s.violence?.assaults||0)} (${n(s.violence?.deaths||0)})</b></div>
      <div>Multas aplicadas<b>${n(P.fines||0)}</b></div>
      <div>Mercados<b>${n(P.markets.length)}</b></div></div>
      <div class="an-block an-gap"><h3>Quem decide o quê, em cada grupo</h3>
        ${gov?`<div class="an-funds"><table><thead><tr><th>Grupo</th>${Object.values(domName).map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${gov}</tbody></table></div>`:help('Não há grupos.')}
        ${help('Ninguém nasce chefe. Cada pessoa passa a acatar outra num domínio (guerra, partilha, julgamento, ritos, ofícios, falar pelo grupo) quando essa outra a protege, sustenta, ensina, conduz os ritos ou vence brigas. Quando a deferência se concentra em uma pessoa, surge um chefe; em poucas, um conselho; espalhada, uma assembleia ou um consenso. A forma muda com a cultura e a história de cada grupo, e um mesmo grupo pode ter chefe de guerra e assembleia para a partilha.')}
      </div>
      <div class="an-columns an-gap"><div class="an-block"><h3>Leituras do que emergiu</h3>
        ${(P.readings||[]).map(r=>`<div class="an-description">• ${safe(r.t)}</div>`).join('')||help('Nada reconhecível ainda.')}
        <h3 style="margin-top:10px">Assentamentos</h3>
        ${(P.settlements||[]).filter(x=>x.n>=3).slice(0,8).map(x=>row(safe(x.kind),x.n+' moradas · '+x.people+' pessoas')).join('')||help('Ainda não há aglomerações de moradas.')}
        ${row('Migrações',P.migrations||0)}${row('Trechos calçados',P.paved||0)}${row('Trilhas abertas pelo uso',s.stats.trails||0)}
      </div><div class="an-block"><h3>Conflito e justiça</h3>
        ${wars.join('')||help('Nenhuma guerra em curso.')}
        ${(P.warLog||[]).slice(-4).map(w=>`<div class="an-description">${safe(w.a)} × ${safe(w.b)}: ${minute(w.since)}–${minute(w.end)}</div>`).join('')}
        ${row('Compensações de sangue pagas',P.wergeld||0)}${row('Banquetes oferecidos',P.feasts_n||0)}${row('Normas votadas para lugares',s.rules.filter(r=>r.site!=null).length)}
        ${row('Meio de troca recorrente',s.stats.money?safe(s.stats.money.name)+' · liquidez percebida por '+pct(s.stats.money.acc):'sem evidência suficiente')}
        ${row('Compras para revenda no minuto',s.stats.forResale||0)}${row('Repasses a terceiros',s.stats.indirect||0)}
        ${row('Notícias comerciais assimiladas',s.stats.tradeNews||0)}
        <h3 style="margin-top:10px">Posições sociais</h3>
        ${Object.entries(s.stats.roles||{}).map(([role,count])=>row(safe(role),count)).join('')||help('Nenhuma posição consolidada.')}
        ${help('Uma pessoa pode ocupar várias posições. A remuneração inclui soldos e sustento. A extração forçada mede entregas sob cativeiro.')}
        <h3 style="margin-top:10px">Últimas agressões</h3>
        ${fights.map(e=>`<div class="an-description">${minute(e.frame/120)} · ${safe(e.text)}</div>`).join('')||help('Nenhuma.')}
        ${help('Agredir é uma ação própria, sem roubo. Pode vir de rancor, ciúme, guerra ou de uma obrigação: pactos de defesa mútua, proteção paga, encomenda, vingança conjunta e normas de revide. Quem presencia guarda a notícia e a repassa, e isso muda reputações. Multas sobem a cada reincidência e vão para quem vigia. Na fome, a regra é relevada.')}
      </div></div>`;
  }
  // ---------- Línguas ----------
  // Natureza e cultura material: clima, fauna, doenças, culinária, roças e obras.
  function material(s){
    const H=s.history||[],sum=k=>H.reduce((v,m)=>v+(m[k]||0),0);
    const row=(k,v)=>`<tr><td style="text-align:left">${k}</td><td><b>${v}</b></td></tr>`;
    const table=rows=>`<table><tbody>${rows.join('')}</tbody></table>`;
    const pct=v=>Math.round(100*(v||0))+'%',n=v=>Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
    const W=s.world,fauna={};
    for(const a of W.animals)if(!a.dead){const f=fauna[a.species]??={n:0,tame:0,bold:0,food:0};f.n++;if(!a.wild)f.tame++;f.bold+=a.genes?.bold??.5;f.food+=Math.max(0,a.food??0)}
    const sp=Object.entries(fauna).sort((a,b)=>b[1].n-a[1].n).map(([k,f])=>`<tr><td style="text-align:left">${safe(Nature.SPECIES[k]?.name||k)}</td><td>${f.n}</td><td>${f.tame}</td><td>${pct(f.food/f.n)}</td><td>${f.bold/f.n>.56?'ousada':f.bold/f.n<.44?'arisca':'média'} (${n(f.bold/f.n*100)})</td></tr>`).join('');
    const cl=s.climate||{},dish=[...(s.cuisine?.dishes?.values()||[])].sort((a,b)=>b.n-a.n).slice(0,8);
    const hc=s.health?.cases||{},ag=s.agro||{};
    const works={};for(const w of s.works||[])if(w.done)works[w.type]=(works[w.type]||0)+1;
    const cures={};for(const a of s.agents)for(const [k,b] of a.cures||[])if(b.n>=2){const c=cures[k]??={n:0,v:0};c.n++;c.v+=b.v}
    const curesTop=Object.entries(cures).sort((a,b)=>b[1].n-a[1].n).slice(0,6).map(([k,c])=>row(safe(k.replace('|',': ')),c.n+' pessoas · efeito crido '+n(c.v/c.n)));
    return `<section class="an-block"><h3>Clima</h3>${table([row('Estação',safe(Climate.seasonOf?.(s)||'—')),row('Eventos climáticos',cl.events||0),row('Chuva média (0 a 1)',n(s.stats.meanRain)),row('Crescimento das plantas',pct(s.stats.meanGrow)),row('Minutos de frio ao relento',n(sum('cold')))])}</section>
      <section class="an-block"><h3>Fauna</h3><table><thead><tr><th>Espécie</th><th>Vivos</th><th>Domesticados</th><th>Alimentação</th><th>Temperamento médio</th></tr></thead><tbody>${sp}</tbody></table>
      ${help(`Nascimentos ${sum('animalBirths')} · mortes de fome ${sum('animalStarved')} · de velhice ${sum('animalOld')} · pasto disponível ${pct(s.stats.vegMean)}. O temperamento é herdado: onde a caça pesa, os ariscos sobrevivem mais.`)}</section>
      <section class="an-block"><h3>Doenças e remédios</h3>${table(Object.entries(hc).map(([k,v])=>row(safe(Health.DIS[k]?.name||k),v+' casos')).concat([row('Tratamentos',s.health?.treated||0),row('Curas (com ou sem remédio)',s.health?.cured||0)]))}
      ${curesTop.length?'<h3>O que se acredita que cura</h3>'+table(curesTop):''}${help('As crenças vêm da comparação entre o que a pessoa esperava da doença e o que aconteceu: podem estar certas ou ser crendices.')}</section>
      ${typeof Doentes!=='undefined'?Doentes.html(s,safe):''}
      <section class="an-block"><h3>Culinária</h3>${table([row('Refeições preparadas',s.cuisine?.meals||0),row('Pratos diferentes',s.cuisine?.dishes?.size||0)].concat(dish.map(d=>row(safe(d.name),d.n+'×'))))}</section>
      <section class="an-block"><h3>Roças</h3>${table([row('Lotes semeados',ag.sown||0),row('Em consórcio',ag.mixed||0),row('Em monocultura',ag.mono||0),row('Adubações',ag.fertilized||0),row('Compostagens',ag.composted||0),row('Pragas',ag.blights||0),row('Culturas aprendidas',ag.learned||0)])}</section>
      <section class="an-block"><h3>Obras</h3>${table(Object.entries(works).map(([k,v])=>row(safe(Works.DESIGNS[k]?.name||k),v)).concat([row('Em construção',(s.works||[]).filter(w=>!w.done).length),row('Templos',(s.temples||[]).length),row('Ritos',s.wstats?.rites||0),row('Visitas às praças',s.wstats?.plaza||0),row('Ornamentos postos',s.wstats?.orn||0)]))}</section>`;
  }
  function languages(s){
    const L=s.lang;if(!L)return help('Línguas indisponíveis.');
    const byId=new Map(L.tree.map(x=>[x.id,x]));
    const kids=new Map();for(const x of L.tree)for(const p of x.parents)(kids.get(p)||kids.set(p,[]).get(p)).push(x);
    const seen=new Set();
    const node=(x,d)=>{if(seen.has(x.id))return '';seen.add(x.id);
      return `<div class="an-description" style="padding-left:${d*16}px">${d?'└ ':''}<b>${safe(x.name)}</b> ${x.died!=null?'<span style="opacity:.6">extinta '+minute(x.died)+'</span>':x.n+' falantes'}${x.mixed?' · mista':''}${x.parents.length>1?' (de '+x.parents.map(p=>safe(byId.get(p)?.name||'?')).join(' + ')+')':''} · desde ${minute(x.born)}</div>`+(kids.get(x.id)||[]).map(c=>node(c,d+1)).join('')};
    const roots=L.tree.filter(x=>!x.parents.length);
    const bil=s.agents.filter(a=>(a.known||[]).some(k=>k.c>.3)).length;
    const pairs=[];for(const a of L.list)for(const b of L.list)if(a.id<b.id)pairs.push(row(safe(a.name)+' ↔ '+safe(b.name),pct(Math.exp(-Math.pow(Lang.d2(a.centroid,b.centroid)/.13,2)))));
    return `<div class="an-inset">
      <div>Línguas faladas<b>${n(L.list.length)}</b></div>
      <div>Já surgiram<b>${n(L.tree.length)}</b></div>
      <div title="Pessoas cuja fala está entre duas línguas">Zona cinzenta<b>${pct(L.gray||0)}</b></div>
      <div>Bilíngues<b>${n(bil)}</b></div></div>
      <div class="an-columns an-gap"><div class="an-block"><h3>Árvore das línguas</h3>${roots.map(r=>node(r,0)).join('')}
        ${help('Cada pessoa fala do seu jeito, e esse jeito muda um pouco ao acaso. Quem conversa muito se aproxima na fala. Quem não se entende pode aprender a língua do outro, mais depressa se tiver talento e se as culturas forem próximas. Uma língua é só um conjunto de falas parecidas: pode se dividir, se misturar com outra ou desaparecer, e há falas de transição entre elas.')}
      </div><div class="an-block"><h3>Inteligibilidade entre as línguas atuais</h3>${pairs.join('')||help('Só há uma língua.')}
        ${help('Entender-se facilita pactos, notícias, ensino de técnicas e trocas, e faz a cultura circular. Quem quase não se entende influencia pouco a cultura do outro e tende a se diferenciar.')}
      </div></div>`;
  }
  // Leitura dos padrões institucionais que emergiram. Nada aqui altera a simulação.
  function regimes(s){
    const h=history(s),win=h.slice(-15);
    if(!win.length)return help('Os regimes serão lidos a partir do primeiro minuto completo.');
    const sum=f=>win.reduce((v,x)=>v+(f(x)||0),0);
    const flow=k=>sum(x=>x.flows[k]);
    const moved=channels.reduce((v,c)=>v+flow(c[0]),0)||1,circ=moved-flow('own')||1;
    const last=latest(h);
    const kinds={};for(const p of s.pacts)if(!p.misunderstood)kinds[p.kind]=(kinds[p.kind]||0)+1;
    const cvs=Object.values(last.prices||{}).map(x=>x.cv);
    const converge=cvs.length?Math.max(0,1-cvs.reduce((v,x)=>v+x,0)/cvs.length):0;
    const red=sum(x=>x.redeemed),def=sum(x=>x.defaults);
    const N=s.agents.length;
    const clamp1=v=>Math.max(0,Math.min(1,v));
    const items=[
      ['Reciprocidade',mint,clamp1(flow('gift')/circ*2+((kinds.aid||0)+(kinds.share||0))/N),
        `Dádivas são ${pct(flow('gift')/circ)} da circulação; ${(kinds.aid||0)+(kinds.share||0)} pactos de socorro ou partilha ativos.`],
      ['Redistribuição',sky,clamp1((flow('common')+flow('tribute'))/circ*2+sum(x=>x.deposits)/Math.max(1,sum(x=>x.foodProduced))),
        `Fundos e tributos somam ${pct((flow('common')+flow('tribute'))/circ)} da circulação; depósitos de ${n(sum(x=>x.deposits))} unidades em 15 min.`],
      ['Mercado',teal,clamp1((flow('trade')+2*flow('teach'))/circ*1.5*(.4+.6*converge)),
        `${n(sum(x=>x.swaps))} trocas em 15 min; escambo e ensino pago são ${pct((flow('trade')+2*flow('teach'))/circ)} da circulação (sem contar a convergência de preços).${cvs.length?' Os preços variam '+pct(1-converge)+' em torno da média: quanto menor, mais um preço comum se firmou.':' Ainda não há preços estáveis.'}`],
      ['Crédito',sand,clamp1(flow('credit')/circ*2+(last.tokens||0)/N*.5)*(red+def?.4+.6*red/(red+def):.6),
        `${last.tokens||0} marcas circulando; ${red} honradas e ${def} calotes em 15 min.${sum(x=>x.tokenMoves)?' Marcas já passaram de mão em mão como pagamento '+sum(x=>x.tokenMoves)+' vezes.':''}`],
      ['Propriedade',gold,clamp1((last.properties||0)/Math.max(4,N*.25)+flow('rent')/circ*2),
        `${last.properties||0} de ${last.claimed||0} objetos reivindicados são respeitados como propriedade. A renda de uso é ${pct(flow('rent')/circ)} da circulação.`],
      ['Grupos',lilac,clamp1((last.grouped||0)*(last.groups>1?1:.5)),
        `${last.groups||0} grupos reúnem ${pct(last.grouped||0)} da população. Desigualdade de status (Gini): ${n(last.statusGini||0,2)}.`],
      ['Conflito',coral,clamp1(flow('raid')/circ*2+sum(x=>x.violations)/N),
        `A apropriação é ${pct(flow('raid')/circ)} da circulação; ${sum(x=>x.violations)} violações de acordos sobre recursos e ${sum(x=>x.punish)} punições em 15 min.`]
    ];
    const bars=items.map(([name,col,v,text])=>`<div class="an-block" style="margin:0"><div class="an-head"><h3>${dot(col)} ${name}</h3><b>${pct(v)}</b></div>
      <div class="an-flow" style="margin:6px 0"><span style="background:${col};width:${Math.max(1,v*100)}%"></span></div>${help(text)}</div>`).join('');
    const groups=(s.groups||[]).map(g=>{
      const ms=g.members.map(i=>s.all[i]);
      const st=ms.reduce((v,a)=>v+(a.status||0),0)/ms.length;
      const funds=s.world.funds.filter(f=>f.group===g.id).map(f=>f.id+1).join(', ')||'–';
      return `<tr><td>${dot(['#ffcf67','#7fd6ff','#ff8fb1','#a4f07a','#c6a2ff','#ffa45c','#5ce0c6','#f0f07a'][g.id%8])}${safe(g.name)}</td><td>${ms.length}</td><td>${safe(s.all[g.leader].name)}</td><td>${pct(st)}</td><td>${funds}</td></tr>`;
    }).join('');
    const prices=Object.entries(last.prices||{}).map(([k,x])=>`<tr><td>${safe(Economy.GOODS[k]?.name||k)}</td><td>${n(x.mean,2)}</td><td>${pct(x.cv)}</td><td>${x.n}</td></tr>`).join('');
    const seq=(s.seqLog||[]).map((x,i)=>[i,minute(x.frame/120)+' · '+x.label]).reverse();
    const pk=Object.entries(kinds).sort((a,b)=>b[1]-a[1]);
    const kindName={aid:'socorro mútuo',share:'partilha de produção',recognize:'reconhecimento mútuo de recursos',access:'acesso com repasse (renda)',exclude:'pagamento para não usar',guard:'proteção em troca de bens',fund:'depósito em troca de vigilância',commons:'roça comum protegida',third:'entrega a terceiro',inform:'troca de informação',boycott:'boicote combinado',lend:'empréstimo de ferramenta',union:'união com exclusividade mútua',pledge:'exclusividade em troca de sustento',custody:'exclusividade em troca de proteção',cofound:'construir um fundo juntos',nosteal:'não roubar nem agredir',defense:'defesa mútua',guardian:'proteção armada paga',hit:'encomenda de agressão',revenge:'vingança conjunta',fundpeace:'não saquear o fundo',replant:'acesso em troca de replantio',fishtruce:'trégua de pesca',expedition:'expedição conjunta',surrender:'rendição',truce:'trégua',gathering:'reunir-se para oferendas',nofire:'não queimar a mata',peace:'não agressão',tribute:'tributo por paz',exchange:'troca entre grupos',territory:'território respeitado',alliance:'aliança',vassal:'proteção de um grupo',admission:'adesão a um grupo'};
    return `${help('Pontuações de 0 a 100% calculadas nos últimos 15 minutos. Elas descrevem padrões que surgiram das cláusulas simples: nenhum agente tem uma regra de mercado, crédito ou propriedade. Esses regimes aparecem quando as trocas, as marcas e o respeito a reivindicações se repetem.')}
      <div class="an-columns an-gap" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">${bars}</div>
      <div class="an-columns an-gap"><div class="an-block"><h3>Tipos de pacto ativos</h3>
        ${pk.length?'<div class="an-gap">'+pk.map(([k,v])=>row(kindName[k]||k,v)).join('')+'</div>':help('Nenhum pacto ativo.')}
      </div><div class="an-block"><h3>Grupos</h3>
        ${groups?`<div class="an-funds"><table><thead><tr><th>Grupo</th><th>Membros</th><th>Liderança</th><th>Status médio</th><th>Fundos</th></tr></thead><tbody>${groups}</tbody></table></div>`:help('Ainda não há grupos com três ou mais membros.')}
        ${help('Grupos surgem dos laços de cooperação (pactos, trocas e dádivas). A liderança é quem tem mais status: reputação percebida mais prestígio por dar. A tecla G mostra os grupos no mapa.')}
      </div></div>
      <div class="an-columns an-gap"><div class="an-block"><h3>Preços que emergiram</h3>
        ${prices?`<div class="an-funds"><table><thead><tr><th>Bem</th><th>Comida por unidade</th><th>Variação</th><th>Trocas</th></tr></thead><tbody>${prices}</tbody></table></div>`:help('Ainda não houve trocas suficientes entre comida e outros bens.')}
        ${help('Cada troca é uma barganha de Nash entre duas pessoas. Se os termos convergem, um preço comum se forma sem que ninguém o defina.')}
      </div><div class="an-block"><h3>Jogos sequenciais de crédito</h3>
        ${seq.length?`<select class="an-pair" data-seq aria-label="Ver jogo sequencial">${options(seq,seq[0][0])}</select><div data-seqgame>${(()=>{const x=s.seqLog[seq[0][0]];return matrix(s,{a:x.a,b:x.b,label:x.label,game:x.game,since:x.frame/120,round:x.frame/120,activeA:true,activeB:true})})()}</div>`:help('Nenhuma marca foi cobrada ainda. Quando alguém cobra, o emissor decide se honra, olhando para a própria reputação.')}
      </div></div>`;
  }

  const parameters=CatalogoMenu.all().filter(f=>f.type!=='seed').map(f=>[f.key,f.name,f.unit]);
  function settings(cfg,old){
    const rows=[];
    const show=(v,unit)=>unit==='?'?(v?'Sim':'Não'):unit==='%'?pct(v,1):n(v,2)+unit;
    for(const field of CatalogoMenu.all()){
      if(field.advanced&&CatalogoMenu.value(cfg,field)===field.default&&(!old||CatalogoMenu.value(old,field)===field.default))continue;
      const format=c=>{const value=CatalogoMenu.value(c,field);return field.type==='seed'?value:value==null?'Automático':show(field.type==='toggle'?CatalogoMenu.checked(field,value):value,field.unit)};
      rows.push([field.name,format(cfg),old&&format(old)]);
    }
    const describe=t=>{
      if(!t)return '–';
      const when={safe:'com reserva',need:'se houver carência',low:'com fundo baixo',always:'sempre'}[t.when];
      const fractional=['deposit','give','aid','guard','watch','tribute','rent','care','fundcap','fundmin'];
      const norm=typeof Social!=='undefined'?Social.RULES?.[t.action]:null;
      if(norm&&!fractional.includes(t.action)){let txt;try{txt=norm.label(t.frac||0,t.resource)}catch(e){txt=t.action}return txt+(t.cond?.items?.length&&typeof Cond!=='undefined'?' · quando '+Cond.text(t.cond):'')}
      const action={deposit:'depositar',give:'dar da produção',aid:'dar da caverna',guard:'guardar fundo',watch:'guardar caverna',tribute:'entregar à liderança',rent:'repassar a quem reivindica o recurso'}[t.action]||t.action;
      const resource=t.action==='guard'||t.action==='watch'?'do trabalho':{f:'de frutas',g:'de grãos',m:'de carne',food:'de comida',w:'de madeira',s:'de pedra',k:'de ferramentas',all:'de cada bem'}[t.resource]||'';
      const fund=t.action==='deposit'||t.action==='guard'||t.when==='low'?(t.fund==null||t.fund<0?' · fundo do grupo ou da vizinhança, se houver':' · fundo '+(t.fund+1)):'';
      return action+' '+pct(t.frac,1)+' '+resource+' · '+when+fund;
    };
    const gdesc=g=>g?(g.name||'sem nome')+' · '+pct(g.share,0)+(g.terms?.length?' · '+g.terms.map(x=>x.action).join(', '):''):'–';
    for(let i=0;i<Math.max(cfg.groups?.length||0,old?.groups?.length||0);i++)
      rows.push(['Grupo inicial '+(i+1),gdesc(cfg.groups?.[i]),gdesc(old?.groups?.[i])]);
    for(let i=0;i<Math.max(cfg.terms?.length||0,old?.terms?.length||0);i++)
      rows.push(['Cláusula '+(i+1),describe(cfg.terms?.[i]),describe(old?.terms?.[i])]);
    const changed=rows.filter(([,a,b])=>!old||a!==b);
    return `<details class="an-gap"><summary>${old?'Diferenças nas condições iniciais':'Condições iniciais'}</summary>
    ${changed.length?`<div class="an-funds"><table style="table-layout:fixed;overflow-wrap:anywhere">
      <thead><tr><th>Parâmetro</th><th>Atual</th>${old?'<th>Anterior</th>':''}</tr></thead>
      <tbody>${changed.map(([title,a,b])=>`<tr><td>${title}</td><td>${safe(a)}</td>${old?'<td>'+safe(b)+'</td>':''}</tr>`).join('')}</tbody>
    </table></div>`:help('As duas simulações começaram com os mesmos parâmetros e a mesma semente.')}
    </details>`;
  }

  // ---------- Estados e regimes políticos ----------
  // Onde se vê quando surgem autoridade, Estados, justiça e regimes de coordenação, e em que grupo, domínio e pessoa.
  // Os marcos (marcos.js) são conferidos a cada minuto por critérios simples e escritos; nada aqui decide ou favorece um arranjo.
  const mf={cat:'',status:'',group:'',metric:0,domain:''};
  const nm=(s,id)=>s.all?.[id]?.name||'?';
  const modeText={chefe:'chefe',conselho:'conselho',assembleia:'assembleia',consenso:'consenso',ninguem:'ninguém decide'};
  const modeColor={chefe:coral,conselho:gold,assembleia:mint,consenso:sky,ninguem:lilac};
  const mk=x=>x.marcos||{};
  const STATE_SERIES=s=>{
    const dom=typeof Polity!=='undefined'?Polity.DOMAINS:[];
    const dcol=[coral,gold,mint,sky,lilac,sand];
    const list=[
      ['Modos de decisão nos grupos','Quantos pares (grupo, domínio) são decididos por chefe, conselho, assembleia, consenso ou por ninguém. Cada grupo tem seis domínios: guerra, falar pelo grupo, partilha, julgar, ritos e ofícios.',
        Object.keys(modeText).map(k=>[modeText[k],modeColor[k],x=>mk(x).modes?.[k]||0])],
      ['Concentração de poder','A parte de toda a deferência do vale que vai para a pessoa mais ouvida e para as cinco mais ouvidas (em %), e quantas pessoas recebem deferência relevante.',
        [['Mais ouvida (%)',coral,x=>100*(mk(x).topShare||0)],['Cinco mais ouvidas (%)',gold,x=>100*(mk(x).top5Share||0)],['Pessoas com deferência ≥ 2',sky,x=>mk(x).leaders||0]],100],
      ['Estados','Estados vivos, formados desde o início, policiais pagos e grupos sob algum governante.',
        [['Vivos',coral,x=>mk(x).states?.vivos||0],['Formados',gold,x=>mk(x).states?.total||0],['Policiais',sky,x=>mk(x).states?.pol||0],['Grupos governados',mint,x=>mk(x).states?.grupos||0]]],
      ['Estados: legitimidade e carga','Média dos Estados vivos. Legitimidade = serviço percebido menos carga. A taxa efetiva inclui o que a assimetria de informação deixa cobrar a mais.',
        [['Legitimidade (%)',mint,x=>100*(mk(x).states?.legit||0)],['Taxa efetiva (%)',coral,x=>100*(mk(x).states?.tax||0)]],100],
      ['Circulação por canal (15 min)','Parte do que circulou nos últimos 15 minutos em cada canal, sem contar o que cada um guarda para si (em %). Nenhum canal é favorecido: o que predomina vem do que as pessoas fizeram.',
        Object.keys(Marcos.CHANNELS).map((k,i)=>[Marcos.CHANNEL_NAME[k],[mint,sky,teal,gold,rose,coral,lilac][i%7],x=>100*(mk(x).share?.[k]||0)]),100],
      ['Fundos por regime de coordenação','Quantos fundos funcionam por acesso livre, fichas de trabalho, planejador ou iteração participativa, e quantos estão federados ou com planejador entrincheirado.',
        [['Acesso livre',sand,x=>mk(x).funds?.livre||0],['Fichas',gold,x=>mk(x).funds?.fichas||0],['Planejador',coral,x=>mk(x).funds?.plano||0],['Iteração participativa',mint,x=>mk(x).funds?.jfi||0],['Federados',sky,x=>mk(x).funds?.fed||0],['Planejador entrincheirado',lilac,x=>mk(x).funds?.firme||0]]],
      ['Guerra e exércitos','Guerras declaradas em curso e exércitos em marcha.',
        [['Guerras',coral,x=>mk(x).wars||0],['Exércitos',gold,x=>mk(x).armies||0]]],
      ['Marcos políticos','Quantos marcos valem agora, quantos já valeram alguma vez e o total de marcos conferidos.',
        [['Valem agora',gold,x=>mk(x).active||0],['Já ocorreram',mint,x=>mk(x).ever||0],['Total conferido',sky,x=>mk(x).total||0]]]
    ];
    const gs=(s.groups||[]).filter(g=>g.members.length);
    const g=gs.find(x=>String(x.id)===String(mf.group))||gs[0];
    if(g)list.push(['Um grupo, por domínio · '+g.name,'Concentração da deferência em cada domínio do grupo escolhido (a parte que vai para a pessoa mais ouvida, em %) e o índice de hierarquia do grupo. Perto de 0: decisão espalhada. Acima de 50: costuma haver chefe.',
      [...dom.map((d,i)=>[Polity.DOMAIN_TEXT[d],dcol[i%6],x=>100*(mk(x).g?.[g.id]?.c?.[d]||0)]),['Hierarquia do grupo',teal,x=>100*(mk(x).g?.[g.id]?.h||0)]],100]);
    return list;
  };
  function statesTab(s){
    if(typeof Marcos==='undefined'||!s.marcos)return help('Os marcos políticos serão lidos a partir do primeiro minuto completo.');
    const R=s.marcos,v=Marcos.survey(s),DOM=v.DOM;
    const when=f=>f==null?'–':minute(f/120);
    const cats=Object.entries(Marcos.CATS);
    const rowsAll=Marcos.DEF.map(d=>({d,st:Marcos.status(s,d.id)}));
    const shown=rowsAll.filter(x=>(!mf.cat||x.d.cat===mf.cat)&&(!mf.status||x.st===mf.status));
    const done=rowsAll.filter(x=>x.st!=='nunca').length;
    const stColor={vale:mint,'já valeu':sand,nunca:'#8a8a94'};
    const marksRows=shown.map(({d,st})=>{
      const f=R.first[d.id];
      return `<tr title="${safe(d.rule)}"><td>${safe(d.name)}<br><span style="color:#c5c2c1;font-size:12px">${safe(Marcos.CATS[d.cat])}</span></td>
        <td style="color:${stColor[st]};font-weight:800">${st==='vale'?'vale agora':st==='já valeu'?'já valeu':'ainda não'}</td>
        <td>${f?when(f.frame):'–'}</td>
        <td>${R.now[d.id]&&R.since[d.id]!=null?when(R.since[d.id]):R.lost[d.id]!=null?'parou em '+when(R.lost[d.id]):'–'}</td>
        <td>${n(R.mins[d.id]||0,0)}</td><td style="text-align:left">${safe(R.now[d.id]?R.detail[d.id]:f?.detail||'')}</td></tr>`;
    }).join('');
    // Grupos: quem decide o quê, com a concentração da deferência em cada domínio.
    const gs=v.groups.filter(x=>!mf.group||String(x.g.id)===String(mf.group));
    const domTitle=d=>typeof Polity!=='undefined'?Polity.DOMAIN_TEXT[d]:d;
    const govRows=gs.map(({g,members,gov})=>`<tr><td>${safe(g.name)}</td><td>${members.length}</td><td>${n(100*(g.hier||0),0)}</td>${DOM.map(d=>{const x=gov[d];
      return x?`<td title="${safe(x.holders?.map(i=>nm(s,i)).join(', ')||'ninguém em destaque')} · força ${n(x.strength,2)}" style="color:${modeColor[x.mode]}">${modeText[x.mode]}<br><span style="font-size:12px;color:#c5c2c1">${n(100*x.c,0)}%${x.holders?.length?' · '+safe(nm(s,x.holders[0])):''}</span></td>`:'<td>–</td>'}).join('')}</tr>`).join('');
    const topRows=(R.top||[]).map(x=>`<tr><td>${safe(x.name)}</td><td>${x.group>=0?safe(Social.groupName(s,x.group)):'–'}</td><td>${n(x.recv,1)}</td><td>${x.followers}</td><td>${x.groupsFrom}</td>
      <td style="text-align:left">${Object.entries(x.doms).sort((a,b)=>b[1]-a[1]).map(([d,w])=>domTitle(d)+' '+n(w,1)).join(' · ')}</td><td>${x.chief.length?safe(x.chief.map(domTitle).join(', ')):'–'}</td></tr>`).join('');
    const stRows=v.states.map(x=>{
      const subs=typeof Estado!=='undefined'&&!x.dead?(()=>{try{return s.agents.filter(a=>!a.dead&&a.id!==x.ruler&&(x.groups.has(a.group)||(x.origin==='bandido'&&Math.hypot(a.cave.x-x.region.x,a.cave.y-x.region.y)<x.region.r))).length}catch(e){return '–'}})():'–';
      return `<tr><td>${safe(nm(s,x.ruler))}</td><td>${safe(Estado.ORIGIN[x.origin]||x.origin)}</td><td>${[...x.groups].map(g=>safe(Social.groupName(s,g))).join(', ')||'–'}</td><td>${subs}</td>
        <td>${pct(x.tax,0)}${x.asym?' (+'+pct(x.tax*x.asym,0)+' oculto'+(x.exposed?', descoberto':'')+')':''}</td><td>${pct(x.legit,0)}</td><td>${x.enforcers?.length||0}</td><td>${n(x.collected||0,1)} / ${n(x.paid||0,1)}</td><td>${when(x.born)}</td>
        <td style="color:${x.dead?coral:mint};font-weight:800">${x.dead?'caiu':'vivo'}</td></tr>`}).join('');
    let fundRows='';
    try{
      const sm=typeof Conselhos!=='undefined'?Conselhos.summary(s):null;
      fundRows=(sm?.funds||[]).map(f=>`<tr><td>Fundo ${f.id+1}</td><td>${safe(typeof FundoMostra!=='undefined'&&FundoMostra.on(s)?FundoMostra.rotulo(s,s.cons.F[f.id]):Conselhos.NOME[f.regime]||f.regime)}</td><td>${f.n}</td><td>${n(f.load,2)}</td><td>${n(f.cap,1)}</td><td>${n(f.coes,2)}</td><td>${f.planner!=null?safe(nm(s,f.planner)):'–'}</td><td>${f.entrenched?'sim':'não'}</td><td>${f.fed?'sim':'não'}</td></tr>`).join('');
    }catch(e){fundRows=''}
    let sys='';
    try{const x=typeof Conselhos!=='undefined'&&s.cons?Conselhos.system(s):null;if(x)sys=row('Predominante desde o início',safe(x.predominante))+row('Integração (o que circula ÷ o que se produz)',pct(x.integracao,0))+row('Participação de intermediários na troca',pct(x.intermediacao,0))+row('Fundos coordenados',pct(x.fundosCoordenados,0))+row('Minutos com meio de troca',pct(x.moeda,0))}catch(e){}
    const metrics=STATE_SERIES(s);
    mf.metric=Math.min(mf.metric,metrics.length-1);
    const log=R.log.filter(x=>{const d=Marcos.DEF.find(y=>y.id===x.id);return d&&(!mf.cat||d.cat===mf.cat)}).slice(-80).reverse();
    const groupSelect=`<select aria-label="Filtrar por grupo" data-mk="group"><option value="">Todos os grupos</option>${(s.groups||[]).filter(g=>g.members.length).map(g=>`<option value="${g.id}"${String(mf.group)===String(g.id)?' selected':''}>${safe(g.name)}</option>`).join('')}</select>`;
    const catSelect=`<select aria-label="Filtrar por tipo de marco" data-mk="cat"><option value="">Todos os tipos</option>${cats.map(([k,t])=>`<option value="${k}"${mf.cat===k?' selected':''}>${safe(t)}</option>`).join('')}</select>`;
    const stSelect=`<select aria-label="Filtrar por situação" data-mk="status">${[['','Qualquer situação'],['vale','Valem agora'],['já valeu','Já valeram'],['nunca','Ainda não ocorreram']].map(([k,t])=>`<option value="${k}"${mf.status===k?' selected':''}>${t}</option>`).join('')}</select>`;
    const chart=metrics[mf.metric];
    return `${help('Como saber quando algo mais complexo surge: cada marco abaixo tem um critério simples e escrito (passe o mouse sobre a linha para lê-lo). A coluna “Surgiu em” mostra o minuto em que o critério valeu pela primeira vez; “Vale desde” mostra quando voltou a valer; “Minutos” conta há quanto tempo ele vale. Nada disso decide nada na simulação: só observa.')}
      <div class="an-inset"><div title="Marcos que valem agora">Valem agora<b>${n(rowsAll.filter(x=>x.st==='vale').length,0)}</b></div>
        <div>Já ocorreram<b>${done} de ${rowsAll.length}</b></div><div>Estados vivos<b>${v.alive.length}</b></div><div>Guerras em curso<b>${(v.P.wars||[]).filter(w=>!w.over).length}</b></div>
        <div>Pessoa mais ouvida<b>${v.total&&v.ranked[0]?pct(v.ranked[0][1].recv/v.total,0):'–'}</b></div></div>
      <section class="an-block an-gap"><div class="an-head"><h3>Série por minuto</h3><select aria-label="Série" data-mk="metric">${metrics.map((m,i)=>`<option value="${i}"${i===mf.metric?' selected':''}>${safe(m[0])}</option>`).join('')}</select>${mf.metric===metrics.length-1&&metrics.length>8?groupSelect:''}</div>
        <div class="an-labels">${chart[2].map(([label,color,val])=>`<span>${dot(color)} ${safe(label)} <b>${n(val(s.stats),label==='Hierarquia do grupo'||/\(%\)|%/.test(label)?1:0)}</b></span>`).join('')}</div>
        <div class="an-plot" data-states-plot tabindex="0" role="group" aria-label="${safe(chart[0])} por minuto"></div>${help(chart[1])}</section>
      <section class="an-block an-gap"><div class="an-head"><h3>Marcos políticos e econômicos</h3><div class="an-head">${catSelect}${stSelect}</div></div>
        ${shown.length?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Marco</th><th>Situação</th><th>Surgiu em</th><th>Vale desde</th><th>Minutos</th><th style="text-align:left">O que o fez valer</th></tr></thead><tbody>${marksRows}</tbody></table></div>`:help('Nenhum marco com esse filtro.')}</section>
      <section class="an-block an-gap"><div class="an-head"><h3>Quem decide o quê, por grupo</h3>${groupSelect}</div>
        ${govRows?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Grupo</th><th>Pessoas</th><th title="Índice de hierarquia aceita pela cultura do grupo (0 a 100)">Hierarquia</th>${DOM.map(d=>`<th>${safe(domTitle(d))}</th>`).join('')}</tr></thead><tbody>${govRows}</tbody></table></div>`:help('Não há grupos com esse filtro.')}
        ${help('Em cada célula: o modo de decisão, a parte da deferência que vai para a pessoa mais ouvida e quem é. Chefe: mais da metade da deferência numa pessoa (e cultura que aceita hierarquia). Conselho: três pessoas se destacam. Assembleia ou consenso: a deferência é espalhada. Ninguém decide: quase não há deferência.')}</section>
      <section class="an-block an-gap"><h3>Quem mais recebe deferência no vale</h3>
        ${topRows?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Pessoa</th><th>Grupo</th><th>Deferência</th><th>Seguidores</th><th>Grupos de onde vêm</th><th style="text-align:left">Em quê</th><th>Chefe de</th></tr></thead><tbody>${topRows}</tbody></table></div>`:help('Ninguém recebe deferência relevante ainda.')}</section>
      <section class="an-block an-gap"><h3>Estados</h3>
        ${stRows?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Governante</th><th>Origem</th><th>Grupos</th><th title="Aproximação: pessoas dos grupos governados (ou da região, no bandido estacionário)">Súditos</th><th>Taxa</th><th>Legitimidade</th><th>Policiais</th><th>Arrecadado / pago</th><th>Nasceu em</th><th>Situação</th></tr></thead><tbody>${stRows}</tbody></table></div>`:help('Nenhum Estado se formou. Eles só nascem quando um bandido estacionário, um contrato social, escribas, uma coalizão de grupos, uma conquista ou um indivíduo erguido por vários grupos cumprem critérios próprios (estado.js).')}
        ${R.top&&v.t.estFormed?help(`Desde o início: ${v.t.estFormed||0} formados · ${v.t.estFell||0} caíram · ${v.t.estMutiny||0} motins · ${v.t.estSecession||0} rupturas de grupo · ${v.t.estOverthrown||0} rebeliões · ${v.t.estSuccession||0} sucessões.`):''}</section>
      <section class="an-block an-gap"><h3>Fundos e coordenação</h3>
        ${fundRows?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Fundo</th><th>Regime</th><th>Membros</th><th>Carga</th><th>Capacidade</th><th>Coesão</th><th>Planejador</th><th>Entrincheirado</th><th>Federado</th></tr></thead><tbody>${fundRows}</tbody></table></div>`:help('Ainda não há fundo com regime de coordenação.')}
        ${sys}</section>
      ${typeof Potes!=='undefined'?Potes.analise(s,{help,safe}):''}
      <section class="an-block an-gap"><div class="an-head"><h3>Linha do tempo dos marcos</h3>${catSelect}</div>
        ${log.length?log.map(x=>{const d=Marcos.DEF.find(y=>y.id===x.id);return `<div class="an-description">${when(x.frame)} · <b>${safe(d.name)}</b> ${x.ev}${x.detail?' · '+safe(x.detail):''}</div>`}).join(''):help('Nenhum marco ainda.')}</section>`;
  }
  function drawStates(area,s){
    const root=area.querySelector('[data-states-plot]');if(!root)return;
    const series=STATE_SERIES(s)[mf.metric];
    plot(root,series[2],history(s),[],series[3]);
  }
  // Convicções observadas por pessoa: mostra quais instituições passaram a existir
  // para os agentes e em que grupos a realidade delas é compartilhada.
  function reified(s){
    if(typeof Reify==='undefined'||!s.reify)return help('A leitura de reificação fica disponível depois do primeiro minuto completo.');
    const living=s.agents.filter(a=>!a.dead),theta=Reify.THETA||.55,beliefs=new Map();
    for(const a of living)for(const [key,b] of Object.entries(a.instBelief||{})){
      if(!b||!Number.isFinite(b.s))continue;
      const x=beliefs.get(key)||{key,n:0,sum:0,trust:0,believers:0,old:0,fontes:{}};
      if(s.cfg.reifyPratica!==0){
        let attributed=0;for(const [k,v] of Object.entries(b.fontes||{})){x.fontes[k]=(x.fontes[k]||0)+v;attributed+=v}
        if(b.s>attributed)x.fontes.anterior=(x.fontes.anterior||0)+b.s-attributed;
      }
      x.n++;x.sum+=b.s;x.trust+=b.trust||0;x.old+=b.old||0;if(b.s>=theta)x.believers++;
      beliefs.set(key,x);
    }
    const entityName=key=>{
      const [kind,id]=key.split(':');
      if(kind==='pact')return 'Pacto de '+Social.kindName(id);
      if(kind==='fund')return 'Fundo '+(Number(id)+1);
      if(kind==='group')return s.groups.find(g=>g.id===+id)?.name||'Grupo '+(+id+1);
      if(kind==='state'){const st=(s.states||[]).find(x=>String(x.id)===id);return st?'Estado '+(st.name||('#'+id)):'Estado '+id}
      if(kind==='house'){const h=(s.arch?.houses||[]).find(x=>String(x.id)===id);return h?'Casa de registro '+(h.name||('#'+id)):'Casa de registro '+id}
      if(kind==='deity')return s.relig?.deities?.find(d=>String(d.id)===id)?.name||'Entidade religiosa '+id;
      if(kind==='moral')return (s.moral?.tree||[]).find(x=>String(x.id)===id)?.name||'Tronco moral '+id;
      if(kind==='labor')return ({wage:'trabalho assalariado',captive:'trabalho cativo',guard:'guarda paga'})[id]||'Trabalho: '+id;
      if(kind==='credit')return 'Crédito '+(id==='fiat'?'fiduciário':id);
      if(kind==='regime'||kind==='contas')return (kind==='regime'?'Regime ':'Contas ')+key.slice(kind.length+1);
      if(kind==='unidade')return 'Unidade de conta '+key.slice(kind.length+1);
      return kind+': '+id;
    };
    const rows=[...beliefs.values()].map(x=>({ ...x,mean:x.sum/x.n,trust:x.trust/x.n,label:entityName(x.key)}))
      .sort((a,b)=>b.believers-a.believers||b.mean-a.mean||a.label.localeCompare(b.label,'pt-BR'));
    const byKind=new Map();for(const x of rows){const kind=x.key.split(':')[0];const v=byKind.get(kind)||{kind,entities:0,strong:0};v.entities++;v.strong+=x.believers;byKind.set(kind,v)}
    const kindNames={pact:'pactos',fund:'fundos',group:'grupos',state:'Estados',house:'casas de registro',deity:'entidades religiosas',moral:'troncos morais',labor:'formas de trabalho',credit:'cr\u00e9dito',ideol:'doutrinas'};
    const kindRows=[...byKind.values()].sort((a,b)=>b.entities-a.entities).map(x=>row(safe(kindNames[x.kind]||x.kind),x.entities+' entes \u00b7 '+x.strong+' reconhecimentos fortes'));
    const doctrines=Object.values(s.ideologies?.entities||{}).map(e=>({name:e.doctrine||e.kind||e.id,stage:e.stage||'idea',supporters:e.supporters||0,conviction:e.conviction||0,side:e.side?.kind||'\u2014',heresies:e.heresies||0}));
    const stageName={idea:'ideia',symbolic:'simb\u00f3lica',reified:'reificada'};
    const doctrineTable=doctrines.length?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Doutrina</th><th>Est\u00e1gio</th><th>Apoiadores</th><th>Convic\u00e7\u00e3o</th><th>Heresias</th></tr></thead><tbody>${doctrines.map(x=>`<tr><td style="text-align:left">${safe(x.name)}</td><td>${safe(stageName[x.stage]||x.stage)}</td><td>${x.supporters}</td><td>${pct(x.conviction)}</td><td>${x.heresies}</td></tr>`).join('')}</tbody></table></div>`:help('Nenhuma doutrina coletiva registrada ainda.');
    const groups=(s.groups||[]).filter(g=>g.members?.length).map(g=>{
      const people=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead);
      const levels=rows.map(x=>({label:x.label,value:Reify.level(s,people,x.key).s})).sort((a,b)=>b.value-a.value);
      return {name:g.name,n:levels.filter(x=>x.value>=theta).length,top:levels.filter(x=>x.value>=theta).slice(0,2)};
    });
    const table=rows.length?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Ente reconhecido</th><th>Convicção média</th><th>Pessoas acima de ${pct(theta)}</th><th>Confiança</th></tr></thead><tbody>${rows.map(x=>`<tr><td style="text-align:left"><b>${safe(x.label)}</b><br><small>${safe(x.key)}</small>${s.cfg.reifyPratica!==0&&x.sum>0&&Object.keys(x.fontes).length?'<br><small>'+Object.entries(x.fontes).sort((a,b)=>b[1]-a[1]).map(([k,v])=>safe(ReifyPratica.labels[k]||k)+' '+pct(v/x.sum)).join(' · ')+'</small>':''}</td><td>${pct(x.mean)}</td><td>${x.believers}/${living.length}</td><td>${pct(x.trust)}</td></tr>`).join('')}</tbody></table></div>`:help('Ainda não há crenças institucionais registradas. Pactos, grupos, fundos, Estados, trabalho, crédito, casas, entidades religiosas e troncos morais podem ser reconhecidos com o uso e a transmissão entre pessoas.');
    return `<div class="an-inset"><div>Entes observados<b>${rows.length}</b></div><div>Crentes fortes<b>${s.reify.reificadas||0}</b></div><div>Chaves de crença<b>${s.reify.chaves||0}</b></div><div>Limiar de reificação<b>${pct(theta)}</b></div></div>
      <section class="an-block an-gap"><h3>Entes e crenças</h3>${help('Cada linha é uma instituição ou entidade que pelo menos alguém reconhece. Convicção média inclui também os agentes sem crença; “crentes fortes” exige '+pct(theta)+'. Confiança mede se a crença ainda é considerada confiável.')}${table}</section>
      <section class="an-block an-gap"><h3>Entes por categoria</h3>${kindRows.join('')||help('Sem categorias reconhecidas ainda.')}<div class="an-break"></div><h3>Doutrinas coletivas</h3>${doctrineTable}</section>
      <section class="an-block an-gap"><h3>Reconhecimento compartilhado por grupo</h3>${groups.length?`<div class="an-funds"><table><thead><tr><th style="text-align:left">Grupo</th><th>Entes reificados</th><th style="text-align:left">Mais reconhecidos</th></tr></thead><tbody>${groups.map(g=>`<tr><td style="text-align:left">${safe(g.name)}</td><td>${g.n}</td><td style="text-align:left">${g.top.map(x=>safe(x.label)+' ('+pct(x.value)+')').join('<br>')||'–'}</td></tr>`).join('')}</tbody></table></div>`:help('Ainda não há grupos com membros vivos.')}</section>`;
  }
  // Topologia de redes (SPEC §30.5, Issue #55): quatro retratos só de leitura. (1) Grafo de alianças: grupos como nós, pactos entre grupos
  // (p.ga e p.gb) como arestas com espessura pelo número de pactos. (2) Clearing: redes de compensação de dívida do registro (s.tot.regNets...).
  // (3) Dialetos: o idioma de cada pessoa (a.lang, a.langId) em 'dialetos' e a distância média entre eles (Lang.d2). (4) Cosseno normativo:
  // cada grupo vira um vetor de adesão às normas (regras vivas com escopo no grupo, pelo apoio r.support) e o cosseno entre pares de grupos
  // mede o quanto compartilham normas. A pressão de secessão de um grupo é derivada, sem limiar: (1 − cosseno médio com os outros) × (exploração
  // de Roemer do grupo, se positiva) × (1 − peso dos pactos com os outros em relação aos próprios). Nenhum regime é suposto.
  function redes(s){
    const gs=(s.groups||[]).filter(g=>g.members.some(id=>s.all[id]&&!s.all[id].dead));
    if(gs.length<1)return '<p>Sem grupos.</p>';
    const pc=x=>Math.round(100*x)+'%',f=(x,d=2)=>(+x||0).toFixed(d).replace('.',',');
    const idx=new Map(gs.map((g,i)=>[g.id,i]));
    const W=gs.map(()=>gs.map(()=>0)),own=gs.map(()=>0);
    for(const p of s.pacts||[]){if(p.ended)continue;const i=idx.get(p.ga),j=idx.get(p.gb);if(i==null||j==null)continue;if(i===j)own[i]++;else{W[i][j]++;W[j][i]++}}
    // SVG de alianças
    const N=gs.length,R=95,cx=130,cy=120,pos=gs.map((g,i)=>[cx+R*Math.cos(2*Math.PI*i/N-Math.PI/2),cy+R*Math.sin(2*Math.PI*i/N-Math.PI/2)]);
    let svg='<svg width="260" height="240" viewBox="0 0 260 240" style="background:#0001;border-radius:8px">';
    for(let i=0;i<N;i++)for(let j=i+1;j<N;j++)if(W[i][j])svg+=`<line x1="${pos[i][0]}" y1="${pos[i][1]}" x2="${pos[j][0]}" y2="${pos[j][1]}" stroke="#2a7" stroke-width="${Math.min(8,1+W[i][j])}" opacity=".7"><title>${gs[i].name} – ${gs[j].name}: ${W[i][j]} pactos</title></line>`;
    gs.forEach((g,i)=>{const n=g.members.filter(id=>s.all[id]&&!s.all[id].dead).length;svg+=`<circle cx="${pos[i][0]}" cy="${pos[i][1]}" r="${8+Math.min(14,n/3)}" fill="${g.color||'#58a'}" stroke="#222"/><text x="${pos[i][0]}" y="${pos[i][1]+4}" font-size="10" text-anchor="middle" fill="#fff">${(g.name||'').slice(0,3)}</text>`});
    svg+='</svg>';
    // Cosseno normativo
    const kinds=[...new Set((s.rules||[]).filter(r=>r.scope!=null&&idx.has(r.scope)).map(r=>r.kind))];
    const vec=gs.map(g=>kinds.map(k=>{const rs=(s.rules||[]).filter(r=>r.scope===g.id&&r.kind===k);return rs.length?Math.max(...rs.map(r=>r.opinion??.55)):0}));
    const cos=(a,b)=>{let d=0,x=0,y=0;for(let i=0;i<a.length;i++){d+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i]}return x&&y?d/Math.sqrt(x*y):null};
    const C=gs.map((_,i)=>gs.map((_,j)=>i===j?1:cos(vec[i],vec[j])));
    // Dialetos
    const ps=s.agents.filter(a=>!a.dead&&a.lang),ids=[...new Set(ps.map(a=>a.langId))];
    const cen=ids.map(id=>{const m=ps.filter(a=>a.langId===id);return {id,n:m.length,v:m[0].lang.map((_,k)=>m.reduce((p,a)=>p+a.lang[k],0)/m.length)}});
    const dd=(a,b)=>typeof Lang!=='undefined'&&Lang.d2?Math.sqrt(Lang.d2(a,b)):Math.sqrt(a.reduce((p,x,i)=>p+(x-b[i])**2,0));
    let dsum=0,dn=0;for(let i=0;i<cen.length;i++)for(let j=i+1;j<cen.length;j++){dsum+=dd(cen[i].v,cen[j].v);dn++}
    // Clearing
    const T=s.tot||{};
    // Secessão
    const ex=new Map((s.reg?.diag?.exploit||[]).map(e=>[e.grupo,e.indice]));
    const sec=gs.map((g,i)=>{
      const cs=C[i].filter((x,j)=>j!==i&&x!=null),cm=cs.length?cs.reduce((p,x)=>p+x,0)/cs.length:1;
      const out=W[i].reduce((p,x)=>p+x,0),tie=out/(out+own[i]+1);
      const e=Math.max(0,ex.get(g.name)||0);
      return {g,cm,out,own:own[i],e,p:(1-cm)*Math.min(1,e*2+.1)*(1-tie)};
    }).sort((a,b)=>b.p-a.p);
    const table=(h,rows)=>'<table><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table>';
    // Posse plural da terra por bioma (Issue #178): ocupação individual, terra de grupo, comum (Ostrom), sub-lote arrendado ou próprio, terra do governante (Estado) e aluguel de moradia, lado a lado.
    const regs={},rk=(x,y)=>{const r=typeof Climate!=='undefined'&&Climate.regionAt?Climate.regionAt(s,x,y):null;const k=r?.biome||'—';return regs[k]??={ind:0,grp:0,com:0,arr:0,fre:0,est:0,alu:0}};
    const rulers=new Set((s.est?.states||[]).filter(t=>!t.dead).map(t=>t.ruler));
    for(const l of s.lands||[]){if(l.dead)continue;const r=rk(l.x,l.y);if(rulers.has(l.owner))r.est++;else if(l.commons)r.com++;else if(l.tenure==='leasehold')r.arr++;else if(l.tenure==='freehold')r.fre++;else if(l.group!=null)r.grp++;else r.ind++}
    for(const ls of s.alug?.leases||[])if(!ls.done){const lo=s.all[ls.L];if(lo?.cave)rk(lo.cave.x,lo.cave.y).alu++}
    const posse='<h4>Posse da terra por bioma (coexistência)</h4>'+(Object.keys(regs).length?table(['Bioma','Ocupação individual','De grupo','Comum','Sub-lote arrendado','Sub-lote próprio','Do governante','Moradia alugada'],Object.entries(regs).map(([k,r])=>[k,r.ind,r.grp,r.com,r.arr,r.fre,r.est,r.alu])):'<p>Sem terras reivindicadas ainda.</p>');
    return '<h3>Topologia de redes</h3>'
      +'<h4>Alianças entre grupos</h4><div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">'+svg+'<div>'+table(['Grupo','Pactos com outros','Pactos internos'],gs.map((g,i)=>[g.name,W[i].reduce((p,x)=>p+x,0),own[i]]))+'</div></div>'
      +'<h4>Clearing de dívidas (registro)</h4>'+table(['Redes','Unidades compensadas','Redes com 3 ou mais'],[[T.regNets||0,f(T.regNetUnits,1),T.regNetMulti||0]])
      +'<h4>Dialetos</h4>'+(cen.length?table(['Idioma','Pessoas'],cen.map(c=>[safe(s.lang?.list?.find(L=>L.id===c.id)?.name||'Ainda sem língua definida'),c.n]))+`<p>Distância média entre idiomas: ${f(dn?dsum/dn:0,3)}</p>`:'<p>Sem idiomas formados.</p>')
      +'<h4>Cosseno normativo entre grupos</h4>'+(kinds.length?table(['',...gs.map(g=>g.name)],gs.map((g,i)=>[g.name,...C[i].map(x=>x==null?'—':f(x))])):'<p>Nenhum grupo tem normas vivas ainda.</p>')
      +'<h4>Pressão de secessão (derivada)</h4><p>(1 − cosseno médio) × exploração de Roemer × (1 − peso dos pactos com outros grupos). Só ordena os grupos; não há limiar.</p>'
      +table(['Grupo','Cosseno médio','Exploração','Pactos fora','Pactos dentro','Pressão'],sec.map(x=>[x.g.name,f(x.cm),f(x.e),x.out,x.own,f(x.p,3)]))+posse;
  }
  // Matriz ADICO (SPEC §30.2, Issue #54): cada norma conhecida (Conduct.NORMS e normas emergentes com cláusula) em colunas A-D-I-C-O,
  // com esfera temática, status (ativa, sem adeptos, só espelho) e cumprimento × violação lidos de r.due e r.support das regras vivas
  // (Social.tally já os mantém). Filtros por esfera e status; sem número novo no jogo, só leitura.
  let adicoF={esfera:'todas',status:'todos'};
  function adicoSphere(c){
    const a=c.act,S=(...l)=>l.includes(a);
    if(S('assault','execute','raid','muster','march','capture'))return 'Violência e guerra';
    if(S('burn','buildfire','feedfire','relight','extinguish','setpot','stove'))return 'Fogo';
    if(S('gather','mine','plant','harvest','hunt','slaughter','extract','collect','install','tame','fertilize','compost','digore','smelt'))return 'Subsistência e recursos';
    if(S('clear','plantTree','digwell','tendwell','digditch','cleanditch'))return 'Ambiente e água';
    if(S('build','pave','fence','fenceland','construct','contribute','repair','buildsmithy','tendsmithy','claimland','landrule','commonize','placebox'))return 'Obras e terra';
    if(S('fund','redistribute','foundfund','feast','attend','repay','ritual','market','formPact','guard','treat'))return 'Cooperação e fundos';
    return 'Outras';
  }
  function adicoRows(s){
    const rows=[],seen=new Set(),A=Conduct.ACTS||{};
    const live=new Map();for(const r of s.rules||[]){const k=r.kind;if(!live.has(k))live.set(k,[]);live.get(k).push(r)}
    const mk=(id,n,rs)=>{
      const c=n.c,due=rs.reduce((x,r)=>x+(r.due||0),0),sup=due>0?rs.reduce((x,r)=>x+(r.support||0)*(r.due||0),0)/due:null;
      const mirror=Conduct.MIRROR?.[id]||Object.keys(Conduct.MIRROR||{}).find(k=>Conduct.MIRROR[k]===id)||null;
      const oe=c.orElse==null?'—':typeof c.orElse==='object'?('nível '+(c.orElse.tier??'?')+(c.orElse.fine?', multa '+c.orElse.fine:'')):String(c.orElse);
      rows.push({id,label:n.label,d:c.verb==='not'?'Proibição':'Obrigação',i:A[c.act]||c.act,c:c.cond?.items?.length&&typeof Cond!=='undefined'?Cond.text(c.cond):(c.cond?.type&&c.cond.type!=='always'?c.cond.type:'sempre'),o:oe,esfera:adicoSphere(c),n:rs.length,due,sup,mirror,
        status:rs.length?(due>0?'ativa':'adotada, sem aplicações'):(mirror&&live.has(mirror)?'só o espelho':'sem adeptos')});
    };
    for(const [id,n] of Object.entries(Conduct.NORMS||{})){seen.add(id);mk(id,n,live.get(id)||[])}
    for(const r of s.rules||[]){if(r.clause&&!seen.has(r.kind+'#'+r.label)){seen.add(r.kind+'#'+r.label);mk(r.kind||'emergente',{label:r.label||'Norma emergente',c:r.clause},[r])}}
    return rows;
  }
  function adicoTab(area,s){
    if(typeof Conduct==='undefined'){area.innerHTML='<p>Módulo conduct.js ausente.</p>';return}
    const all=adicoRows(s),esf=['todas',...new Set(all.map(r=>r.esfera))].sort((a,b)=>a==='todas'?-1:b==='todas'?1:a.localeCompare(b));
    const sts=['todos','ativa','adotada, sem aplicações','só o espelho','sem adeptos'];
    const rows=all.filter(r=>(adicoF.esfera==='todas'||r.esfera===adicoF.esfera)&&(adicoF.status==='todos'||r.status===adicoF.status));
    const opt=(l,v)=>l.map(x=>`<option${x===v?' selected':''}>${x}</option>`).join('');
    const pc=x=>x==null?'—':Math.round(100*x)+'%';
    const tot=rows.reduce((o,r)=>(o.due+=r.due,o.ok+=r.sup!=null?r.sup*r.due:0,o),{due:0,ok:0});
    area.innerHTML='<h3>Matriz ADICO</h3><p>Atributo (quem), Deôntico (obrigação ou proibição), aIm (ação), Condição e Or else (sanção). Cumprimento vem das aplicações registradas das regras vivas; as violações são as aplicações sem cumprimento.</p>'
      +`<p>Esfera <select data-f="esfera">${opt(esf,adicoF.esfera)}</select> Status <select data-f="status">${opt(sts,adicoF.status)}</select> · ${rows.length} de ${all.length} normas · cumprimento geral ${pc(tot.due?tot.ok/tot.due:null)} em ${Math.round(tot.due)} aplicações</p>`
      +'<table><tr><th>Norma</th><th>Esfera</th><th>D</th><th>I (ação)</th><th>C (condição)</th><th>O (sanção)</th><th>Status</th><th>Regras</th><th>Cumpr.</th><th>Viol.</th><th>Espelho</th></tr>'
      +rows.map(r=>`<tr><td title="${r.id}">${r.label}</td><td>${r.esfera}</td><td>${r.d}</td><td>${r.i}</td><td>${r.c}</td><td>${r.o}</td><td>${r.status}</td><td>${r.n}</td><td>${pc(r.sup)}</td><td>${r.sup==null?'—':Math.round(r.due*(1-r.sup))}</td><td>${r.mirror||'—'}</td></tr>`).join('')+'</table>';
    area.querySelectorAll('select[data-f]').forEach(el=>el.onchange=()=>{adicoF[el.dataset.f]=el.value;adicoTab(area,s)});
  }
  function phenomena(s){
    const live=s.agents.filter(a=>!a.dead),goalName={survive:'sobreviver',subsistence:'subsistir',share:'partilhar',rite:'fazer ritos',protectSacra:'proteger o sagrado',publicWork:'fazer obras públicas',exchange:'trocar',shelter:'buscar abrigo',solvency:'manter reservas',infrastructure:'melhorar infraestrutura',legitimacy:'manter legitimidade',sacraProtection:'proteger locais sagrados'};
    const goals={};for(const a of live){const g=a.ideologyGoal;if(g&&g.until>s.frame)goals[g.kind]=(goals[g.kind]||0)+1}
    const goalRows=Object.entries(goals).sort((a,b)=>b[1]-a[1]).map(([k,v])=>row(safe(goalName[k]||k),v+' pessoas'));
    const groupGoals=(s.groups||[]).filter(g=>g.goals?.length).map(g=>row(safe(g.name),g.goals.map(x=>safe(goalName[x.kind]||x.kind)+' '+pct(x.share||0)).join(', ')));
    const stateGoals=(s.states||[]).filter(st=>!st.dead&&!st.fallen&&st.goals?.length).map(st=>row(safe(st.name||'Estado '+st.id),st.goals.map(x=>safe(goalName[x.kind]||x.kind)+' '+pct(x.share||0)).join(', ')));
    const R=s.relig||{},M=s.moral||{},K=s.knowledge||{},H=s.history||[];
    const deityRows=(R.deities||[]).map(d=>{const believers=live.filter(a=>(a.beliefs?.[d.id]||0)>.1).length;return row(safe(d.name),believers+' crentes · '+n(d.rites||0)+' ritos')});
    const traditionRows=(R.list||[]).slice(0,12).map(t=>row(safe(t.name),n(t.n||0)+' pessoas'+(t.parents?.length?' · herda de '+t.parents.map(id=>safe(R.tree?.find(x=>x.id===id)?.name||('tradição '+(id+1)))).join(', '):'')));
    const activeRecords=(K.records||[]).filter(r=>!r.destroyed&&(r.until==null||r.until>s.frame));
    const kinds={map:'mapas',manual:'receitas e manuais',tally:'tabuletas de contagem',ledger:'livros de fundos',census:'censos'};
    const recordKinds={};for(const r of activeRecords)recordKinds[r.kind]=(recordKinds[r.kind]||0)+1;
    const recordRows=Object.entries(recordKinds).map(([k,v])=>row(safe(kinds[k]||k),v));
    const fires=(s.fires||[]).filter(t=>t.burning>0&&!t.removed),hearths=(s.hearths||[]).filter(h=>!h.dead),lit=hearths.filter(h=>h.lit).length;
    const ignition=Object.entries(s.tot||{}).filter(([k])=>k.startsWith('ignite_')).map(([k,v])=>row(safe(k.replace(/^ignite_/,'').replace(/_/g,' ')),n(v)));
    const skill=live.filter(a=>Number.isFinite(a.fireSkill));
    const fireSkill=skill.length?skill.reduce((v,a)=>v+a.fireSkill,0)/skill.length:0;
    const eventName={alarm:'alarme',birth:'nascimento',death:'morte',grow:'crescimento',fire:'fogo',rule:'norma',group:'grupo',vote:'voto',ritual:'rito',betray:'ruptura',pact:'pacto',state:'Estado'};
    const events=(s.events||[]).slice(-14).reverse().map(e=>`<div class="an-description">${e.frame!=null?minute(e.frame/120):'Agora'} · <b>${safe(eventName[e.type]||e.type||'evento')}</b> ${safe(e.text||'')}</div>`);
    const sums=k=>H.reduce((v,x)=>v+(x[k]||0),0);
    return `<div class="an-columns an-gap">
      <section class="an-block"><h3>Objetivos emergentes</h3>${goalRows.join('')||help('Nenhum objetivo ideológico ativo.')}${groupGoals.length?'<div class="an-break"></div><b>Consenso de grupo</b>'+groupGoals.join(''):''}${stateGoals.length?'<div class="an-break"></div><b>Objetivos de Estado</b>'+stateGoals.join(''):''}${help('Objetivos individuais mudam com necessidades, valores, escrita e instituições reconhecidas; os de grupo aparecem quando há apoio compartilhado.')}</section>
      <section class="an-block"><h3>Religiões, moral e entidades</h3>${row('Tradições ativas',(R.list||[]).length)}${row('Tradições surgidas',(R.tree||[]).length)}${row('Entidades religiosas',(R.deities||[]).length)}${row('Ritos',R.stats?.rites||0)}${row('Cismas / misturas',(R.stats?.splits||0)+' / '+(R.stats?.mixed||0))}${row('Heresias / saídas / motins',(R.stats?.heresias||0)+' / '+(R.stats?.saidas||0)+' / '+(R.stats?.motins||0))}${row('Troncos morais reificados',M.list?.length||0)}${row('Sanções privadas / públicas / judiciais',(M.stats?.private||0)+' / '+(M.stats?.public||0)+' / '+(M.stats?.court||0))}${deityRows.join('')}${traditionRows.join('')||help('Ainda não surgiu tradição religiosa.')}</section>
      <section class="an-block"><h3>Conhecimento registrado</h3>${row('Registros ativos',activeRecords.length)}${row('Aprendizagens em andamento',(K.apprentices||[]).filter(x=>!x.done&&x.until>s.frame).length)}${row('Mapas lidos / manuais estudados',(K.stats?.reads||0)+' / '+(K.stats?.manualReads||0))}${row('Perdas de registros',K.stats?.losses||0)}${recordRows.join('')||help('Ainda não há registros escritos ou portáteis.')}${help('Os registros aparecem quando escrita, mapas e manuais são criados; o conhecimento também circula por aprendizagem.')}</section>
      ${typeof Tecnicas!=='undefined'&&Tecnicas.on(s)?`<section class="an-block"><h3>Modos de contar, combinar e organizar</h3>${Tecnicas.painel(s).map(t=>row(t.nome+(t.congelada?' · congelada':'')+(t.manual?' · em argila':''),t.graus[1]+' ouviram · '+t.graus[2]+' entendem · '+(t.graus[3]+t.graus[4])+' fazem'+(t.versoes?' · '+t.versoes+' variantes':''))).join('')||help('Ninguém descobriu ainda nenhum modo novo. Eles nascem de um aperto sentido muitas vezes.')}</section>`:''}${typeof Caderno!=='undefined'?Caderno.analise(s,{row,help,safe}):''}
      <section class="an-block"><h3>Fogo e técnicas de ignição</h3>${row('Fogueiras vivas / acesas',hearths.length+' / '+lit)}${row('Incêndios ativos / árvores queimadas',fires.length+' / '+n(sums('treesBurned')))}${row('Fagulhas espontâneas',s.tot?.fireSpark||0)}${row('Fogueiras construídas / reacendidas',(s.tot?.fireBuilt||0)+' / '+(s.tot?.fireRelit||0))}${row('Deveres de fogo ativos',(s.fireDuties||[]).filter(d=>d.active).length)}${row('Habilidade média de ignição',skill.length?pct(fireSkill):'–')}${row('Controle de fogo aprendido',live.filter(a=>a.fireControl).length+' pessoas')}${ignition.join('')||help('Ainda não há tentativas de ignição registradas.')}${help('Os métodos e resultados contam ignições por brasa, pederneira e fricção; fogo controlado, fagulhas e deveres de vigia aparecem separadamente.')}</section>
      <section class="an-block" style="grid-column:1/-1"><h3>Acontecimentos recentes</h3>${events.join('')||help('Ainda não há acontecimentos registrados.')}</section>
      </div>`;
  }

  function download(s,previous) {
    const lines=['simulacao;semente;agentes;minuto;frutas;madeira;ferramentas;producao_frutas;producao_madeira;producao_ferramentas;consumo_frutas;necessidade_frutas;perdas_frutas;saldo_frutas;madeira_transformada;desgaste_ferramentas;energia_media;horas_brutas;horas_usadas;horas_guarda;excedente_potencial_h;coleta_em_grupo;pactos;obrigacoes;cumpridas;taxa_cumprimento;gini;retencao;entregas;retiradas_autorizadas;apropriacao;depositos;tentativas_conflito;erro_balanco;regras;regras_emergentes;jogos;equilibrios_mistos;comida;pedra;producao_graos;producao_carne;producao_pedra;troca;credito;renda;tributo;trocas;marcas_emitidas;marcas_honradas;calotes;marcas_em_circulacao;reivindicados;propriedades;violacoes;grupos;gini_status;plantacoes;lotes_cercados;cabras_domesticadas;jogos_sequenciais;cv_precos;'+parameters.slice(1).map(([key])=>'cfg_'+key).join(';')+';cfg_terms'];
    for(const run of [s,previous])if(run){
      const seed=String(run.cfg.seed).replace(/[\r\n]/g,' ').replace(/"/g,'""');
      const code='"'+(/^[\s]*[=+@-]/.test(seed)?"'":'')+seed+'"';
      const quote=data=>'"'+JSON.stringify(data||[]).replace(/"/g,'""')+'"';
      const params=parameters.slice(1).map(([key])=>Number.isFinite(+run.cfg[key])?String(+run.cfg[key]).replace('.',','):'').join(';')+';'+quote(run.cfg.terms);
      const prefix=(run===s?'atual':'anterior')+';'+code+';';
      for(const a of history(run)){
        const cells=[run.cfg.population,a.tick,a.fruit,a.wood,a.tools,a.produced.f,a.produced.w,toolsOf(a.produced),a.consumed,a.need,a.spoiled,a.balance,a.inputW,a.wearK,a.energy,a.gross,a.labor,a.guarding,a.surplus,a.collectors,a.pacts,a.due,a.honored,a.due?a.cooperation:null,a.gini,a.flows.own,a.flows.gift,a.flows.common,a.flows.raid,a.deposits,a.raids,a.error,a.rules,a.emergent,a.games,a.mixed,a.food,a.stone,a.produced.g,a.produced.m,a.produced.s,a.flows.trade,a.flows.credit,a.flows.rent,a.flows.tribute,a.swaps,a.issued,a.redeemed,a.defaults,a.tokens,a.claimed,a.properties,a.violations,a.groups,a.statusGini,a.crops,a.fenced,a.domestic,a.sequential,a.priceCV];
        lines.push(prefix+cells.map(v=>Number.isFinite(v)?String(+v.toPrecision(10)).replace('.',','):'').join(';')+';'+params);
      }
    }
    const file=new Blob(['\ufeff',lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);link.download='Entrevales-'+s.stats.tick+'min.csv';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }

  function open(s,previous=null){
    // Dez temas (abas.js, #563); os quadros de sempre ficam em "Ver detalhes". Sem o módulo, ou com o panorama desligado, volta à barra antiga.
    const NOMES=['Economia','Distribuição','Pactos e regras','Regimes','Vida e cultura','Técnica e ecologia','Governança e conflito','Línguas','Natureza e obras','Regras do material de apoio','Estados e regimes','Monitor do Estado e fundos','Circulação','Entes reificados','Fenômenos recentes','Matriz ADICO','Topologia de redes','Saber técnico','Contas por idade','O que aconteceu','Comparar'],temas=typeof Abas!=='undefined'&&Abas.on(s);
    const abas=`<div class="an-tabs">${NOMES.map((name,i)=>`<button type="button" data-tab="${i}">${name}</button>`).join('')}</div>`;
    const box=openModal('Análise',`<style>${style}</style><div id="analysis">
      <div class="an-bar">
        ${temas?`<div class="an-tabs" style="justify-content:flex-start">${Abas.LISTA.map((a,i)=>`<button type="button" data-tema="${i}">${a.nome}</button>`).join('')}</div>`:abas}
        <span class="an-period">${clock(s.frame??s.tick*120)}</span>
        <button type="button" class="an-csv" title="Baixar indicadores por minuto${previous?' das duas simulações':''}" data-csv>
        <svg width="15" height="15" fill="none" viewBox="0 0 16 16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="M8 1v9M4.5 6.5 8 10l3.5-3.5M2 10v4h12v-4"/></svg> CSV</button>
      </div>
      ${temas?`<div class="an-leitura"></div><details class="an-det"><summary class="an-block">Ver detalhes</summary>${abas}<div class="an-content" style="margin-top:12px"></div></details>`:'<div class="an-content"></div>'}</div>`,900);
    const body=box.querySelector('#analysis'),area=body.querySelector('.an-content');
    const cur=history(s),prev=history(previous),indices=[0,5];
    const leitura=body.querySelector('.an-leitura'),det=body.querySelector('.an-det');
    let tema=0,medida='',tab=temas?Abas.detalhes(0,NOMES.length)[0]:0,windowSize=0,compare=!!prev.length;
    function comparison(){
      return prev.length?`<label><input type="checkbox" data-compare ${compare?'checked':''}> Comparar com a anterior</label>`:'';
    }
    function renderTema(){
      const a=Abas.LISTA[tema],D=Abas.detalhes(tema,NOMES.length);
      body.querySelectorAll('[data-tema]').forEach((b,i)=>b.setAttribute('aria-pressed',String(tema===i)));
      body.querySelectorAll('[data-tab]').forEach(b=>b.hidden=D.length<2||!D.includes(+b.dataset.tab));
      det.querySelector('summary').hidden=!!a.direto;det.querySelector('.an-tabs').hidden=D.length<2;
      leitura.innerHTML=Abas.painel(s,tema,medida,{help,n,safe});Abas.desenha(leitura,s,plot);
      if(det.open)render();
    }
    function irPara(i){tema=i;medida='';tab=Abas.detalhes(i,NOMES.length)[0];area.innerHTML='';det.open=!!Abas.LISTA[i].direto;renderTema()}
    function render(){
      body.querySelectorAll('[data-tab]').forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)));
      if(tab===2){
        area.innerHTML=institutions(s);
        return;
      }
      if(tab===3){
        area.innerHTML=regimes(s);
        return;
      }
      if(tab===4){
        area.innerHTML=life(s);
        return;
      }
      if(tab===10){area.innerHTML=statesTab(s);drawStates(area,s);return}
      if(tab===11){area.innerHTML=typeof Monitor!=='undefined'?Monitor.panel(s,{row,help,pct,n,safe}):help('Módulo monitor.js ausente.');return}
      if(tab===12){
        if(typeof CustosPainel!=='undefined'&&CustosPainel.on(s)){area.innerHTML=CustosPainel.panel(s,{row,help,pct,n,safe})+(typeof TempoRegime!=='undefined'?TempoRegime.painel(s,{help,n,safe}):'')+(typeof LivroTempo!=='undefined'?LivroTempo.painel(s,{row,help,pct,n,safe}):'')+(typeof ContaLarga!=='undefined'?ContaLarga.painel(s,{help,safe}):'');return}
        // Circulação e trocas (SPEC §30.4, #53): rosca de integração econômica (dentro × entre grupos) e conhecidos × estranhos, a partir de s.tot.circ*.
        const T=s.tot||{},pc=(x,y)=>x+y>0?Math.round(100*x/(x+y))+'%':'—',f=x=>(x||0).toFixed(1).replace('.',',');
        const rows=[['Dentro do grupo',T.circIntraN,T.circIntraV],['Entre grupos',T.circInterN,T.circInterV],['Sem grupo (um dos dois)',T.circSemN,T.circSemV],['Entre conhecidos',T.circConhN,T.circConhV],['Entre estranhos',T.circEstrN,T.circEstrV]];
        area.innerHTML='<h3>Circulação e trocas</h3><table><tr><th>Trocas</th><th>Número</th><th>Volume</th></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+(r[1]||0)+'</td><td>'+f(r[2])+'</td></tr>').join('')+'</table>'
          +'<p>Integração entre grupos: '+pc(T.circInterV,T.circIntraV)+' do volume. Estranhos: '+pc(T.circEstrV,T.circConhV)+' do volume.</p>'
          +'<p>Só trocas diretas de bens (barter). Margem de preço entre estranhos e conhecidos não foi medida.</p>';
        return;
      }
      if(tab===13){area.innerHTML=reified(s);return}
      if(tab===14){area.innerHTML=phenomena(s);return}
      if(tab===15){adicoTab(area,s);return}
      if(tab===16){area.innerHTML=redes(s);return}
      if(tab===17){area.innerHTML=typeof Saber!=='undefined'?Saber.panel(s,{help,safe}):help('Módulo saber.js ausente.');return} // S16 (#327)
      if(tab===18){area.innerHTML=typeof ContasIdade!=='undefined'?ContasIdade.panel(s,{help,n,pct,row}):help('Módulo contas-idade.js ausente.');return} // #262
      if(tab===19){area.innerHTML=typeof Panorama!=='undefined'?(typeof PovosLugar!=='undefined'?PovosLugar.painel(s,{help,safe}):'')+Panorama.panel(s,{help,n}):help('Módulo panorama.js ausente.');return} // #565
      if(tab===20){if(typeof Panorama!=='undefined')Panorama.comparar(area,s,previous,{help,n,safe,plot});else area.innerHTML=help('Módulo panorama.js ausente.');return} // #565
      if(tab>=5){area.innerHTML=[s=>ecology(s)+(typeof MoinhoUso!=='undefined'?MoinhoUso.panel(s,{help,n,safe}):''),polity,languages,s=>material(s)+(typeof CavernasPainel!=='undefined'?CavernasPainel.panel(s,{help,n,safe}):''),s=>typeof Regras!=='undefined'?Regras.panel(s,{row,help,pct,n,safe}):''][tab-5](s);return}
      const index=indices[tab],[title,explanation,series,limit]=indicators[index];
      const items=indicators.map(([name],i)=>[i,name]).filter(([i])=>tab?i>=5:i<5);
      const ref=compare?prev:[];
      const legend=series.map(([label,color,val])=>`<span>${dot(color)} ${label} <b>${units(label,val(s.stats))}</b></span>`).join('');
      area.innerHTML=`<section class="an-block">
        <div class="an-head"><select aria-label="Indicador do gráfico" data-metric class="an-title">${options(items,index)}</select>${comparison()}</div>
        <div class="an-labels">${legend}</div>
        <div class="an-plot" tabindex="0" role="group" aria-label="${title} por minuto. Use as setas para consultar o gráfico."></div>
        ${help(explanation)}
        ${help('Medições a cada minuto · Resolução de 0,5 s simulados (0,05 s reais a 1×).')}
        ${compare?help(`<span class="an-seed">Semente atual · ${safe(s.cfg.seed)} &nbsp; Anterior (tracejado) · ${safe(previous.cfg.seed)} até ${minute(latest(prev).tick)}</span>`):''}
        </section>
        ${tab?distribution(cur,ref,windowSize):economy(s)}${settings(s.cfg,compare?previous.cfg:null)}`;
      plot(area.querySelector('.an-plot'),series,cur,ref,limit);
    }
    body.querySelector('[data-csv]').onclick=()=>download(s,previous);
    body.querySelectorAll('[data-tab]').forEach((b,i)=>b.onclick=()=>{tab=i;render()});
    if(temas){
      body.querySelectorAll('[data-tema]').forEach((b,i)=>b.onclick=()=>irPara(i));
      det.ontoggle=()=>{if(det.open)render()};
      leitura.onclick=e=>{const b=e.target.closest?.('[data-ir]');if(b){irPara(+b.dataset.ir);body.querySelector('[data-tema="'+b.dataset.ir+'"]')?.focus()}};
      leitura.onchange=e=>{if(e.target.dataset?.ab==='medida'){medida=e.target.value;renderTema();leitura.querySelector('[data-ab]')?.focus({preventScroll:true})}};
    }
    area.onchange=e=>{
      const d=e.target.dataset;
      if('mk' in d){mf[d.mk]=d.mk==='metric'?+e.target.value:e.target.value;render();area.querySelector('[data-mk="'+d.mk+'"]')?.focus({preventScroll:true});return}
      if('stage' in d){
        const id=+area.querySelector('[data-pair]').value;
        area.querySelector('[data-game]').innerHTML=matrix(s,s.pacts[id],e.target.value==='0');
        area.querySelector('[data-stage]').focus({preventScroll:true});
        return;
      }
      if('seq' in d){
        const x=s.seqLog[+e.target.value];
        if(x)area.querySelector('[data-seqgame]').innerHTML=matrix(s,{a:x.a,b:x.b,label:x.label,game:x.game,since:x.frame/120,round:x.frame/120,activeA:true,activeB:true});
        return;
      }
      if('pair' in d){
        area.querySelector('[data-game]').innerHTML=matrix(s,s.pacts[+e.target.value]);
        return;
      }
      if('metric' in d)indices[tab]=+e.target.value;
      else if('window' in d)windowSize=+e.target.value;
      else if('compare' in d)compare=e.target.checked;
      else return;
      const attr=Object.keys(d)[0];
      render();
      area.querySelector('[data-'+attr+']')?.focus({preventScroll:true});
    };
    if(temas)renderTema();else render();
    let width=body.clientWidth;
    const resize=new ResizeObserver(()=>{
      if(!body.isConnected){resize.disconnect();return}
      if(width!==body.clientWidth){
        width=body.clientWidth;
        if(temas)Abas.desenha(leitura,s,plot);
        const root=area.querySelector('.an-plot');
        if(root&&tab<2){
          const [, ,series,limit]=indicators[indices[tab]];
          plot(root,series,cur,compare?prev:[],limit);
        }
      }
    });
    resize.observe(body);
  }
  return {open};
})();
