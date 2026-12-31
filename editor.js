const Editor = (() => {
  const sections = [[0,'Início'],[1,'Mundo'],[5,'Vida'],[2,'Trabalho e saber'],[3,'Temperamento'],[9,'Cultura e língua'],[10,'Crença e moral'],[4,'Normas'],[6,'Grupos'],[7,'Perfis e partida'],[8,'Avançado']];
  const labels = {
    action:{deposit:'Contribuir para o fundo do grupo ou da vizinhança, se houver',give:'Partilhar produção com o vizinho mais pobre',aid:'Socorrer quem está sem comida',guard:'Vigiar o fundo do grupo ou da vizinhança, se houver',tribute:'Entregar parte da produção à liderança do grupo',rent:'Repassar parte do que se extrai de recurso alheio',respect:'Não usar recursos protegidos por outra pessoa',boycott:'Boicotar trapaceiros',report:'Contar aos outros quem trapaceou',honor:'Aceitar e honrar marcas de crédito',build:'Ajudar a construir o fundo comum e o abrigo coletivo',ritual:'Reunir-se ao entardecer e oferecer conchas',burn:'Queimar oferendas no fogo',nofire:'Não atear fogo à mata',care:'Dar comida a quem cria os filhos que tem com você',exclusive:'Quem está unido não se deita com outros',endogamy:'Não se unir a gente de fora do grupo',peace:'Não atacar gente do próprio grupo',
      noassault:'Não agredir gente do próprio grupo',nosteal:'Não roubar abrigos nem pessoas do próprio grupo',nooutgroupraid:'Não saquear pessoas de fora do grupo',nooutgroupassault:'Não agredir pessoas de fora do grupo',nofundraid:'Não saquear fundos comuns',
      pactAid:'Buscar pactos de ajuda mútua',pactGuard:'Buscar pactos de proteção',pactPeace:'Buscar pactos de paz',pactRaid:'Buscar pactos de saque conjunto',pactOutgroup:'Buscar pactos de agressão contra outsiders',pactBoycott:'Buscar pactos de boicote contra outsiders',pactAny:'Buscar algum pacto mutuamente aceitável',
      executeRulebreaker:'Executar infratores reconhecidos pelo grupo',guardExecuteRulebreaker:'Vigias executam infratores reconhecidos pelo grupo',fightOutsiders:'Atacar pessoas de fora do grupo',guardFightOutsiders:'Combatentes atacam pessoas de fora do grupo',raidOutsiders:'Saquear pessoas de fora do grupo',specialistRaidOutsiders:'Saqueadores atacam pessoas de fora do grupo',raidRulebreakers:'Saquear infratores reconhecidos pelo grupo',
      avenge:'Revidar contra quem atacar um parente',defend:'Defender quem é do grupo quando for atacado',wergeld:'Pagar à família de quem foi morto para encerrar a vingança',
      fine:'Multar quem descumpre o combinado (quem flagra fica com a multa)',quota:'Não tirar de cardumes, juncais e trigais quase esgotados',lowfish:'Não pescar em cardume quase esgotado',
      replant:'Quem derruba árvore planta outra',secret:'Ensinar o ofício só a parentes e aprendizes',feast:'Quem tem fartura oferece banquete aos vizinhos',
      repay:'Retribuir a quem ofereceu banquete',market:'Não brigar no lugar das trocas'},
    resource:{all:'Todos os bens',food:'Comida',f:'Frutas',g:'Grãos',m:'Carne',w:'Madeira',s:'Pedra'}
  };
  const css = `<style>
  #editor{font:600 14px/1.45 Nunito,Arial,sans-serif;color:var(--text);min-width:0}
  #editor *{min-width:0}
  #editor .etabs,#editor .ebar,#editor .eseed{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  #editor .etabs{border-bottom:1px solid var(--edge);padding-bottom:12px}
  #editor .etabs button[aria-pressed=true]{background:#514639;color:var(--gold)}
  #editor .etabs button{color:#d1cacc;font-size:14px}
  #editor h2{font-size:22px;margin:17px 0 3px}
  #editor p{color:var(--muted);margin:0 0 14px}
  #editor .egrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,238px),1fr));gap:9px}
  #editor .ecard,#editor .erule{background:#31303b;border:1px solid var(--edge);border-radius:10px;padding:12px 14px}
  #editor .ecard{display:flex;flex-direction:column;gap:6px}
  #editor .erow{display:flex;align-items:center;justify-content:space-between;gap:8px}
  #editor output{color:var(--gold);font-weight:800;white-space:nowrap}
  #editor input,#editor select{accent-color:var(--gold)}
  #editor input[type=range]{width:100%;margin:5px 0}
  #editor select,#editor input:not([type=range]):not([type=checkbox]){color:var(--text);background:#201f29;border:1px solid #625e69;border-radius:6px;padding:6px 8px;width:100%}
  #editor small{display:block;color:#c8c3c6;font-size:12px}
  #editor .eseed input{flex:1 1 140px}
  #editor .ebar{border-top:1px solid var(--edge);margin-top:16px;padding-top:14px;justify-content:space-between}
  #editor .erule{margin-bottom:9px}
  #editor .erule .erow{margin-bottom:8px}
  #editor .erule label{display:grid;gap:4px}
  #editor button.secondary{border:1px solid #635e68;color:var(--text)}
  #editor button.gold{padding:9px 15px;white-space:normal}
  #editor .econdbox{margin-top:9px;padding:9px 10px;border:1px dashed #5d5866;border-radius:8px;display:grid;gap:7px}
  #editor .econdbox>span{color:var(--muted)}
  #editor .econdbox .erow{flex-wrap:wrap;justify-content:flex-start}
  #editor .econdbox .erow select{flex:1 1 170px;width:auto}
  #editor .econdbox .erow small{flex:1 1 200px}
  #editor .econd{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  #editor .econd>*{flex:1 1 96px;width:auto!important}
  #editor .econd>select:first-child{flex:2.2 1 190px}
  #editor .econd>button{flex:0 0 auto;padding:4px 10px}
  #editor .ecode{display:grid;gap:10px}
  #editor .ecode textarea{display:block;width:100%;min-height:42vh;resize:vertical;padding:12px;border:1px solid #625e69;border-radius:8px;background:#191820;color:#f1efdf;font:13px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace;tab-size:2;white-space:pre;overflow:auto}
  #editor .ecode-actions{display:flex;gap:8px;flex-wrap:wrap}
  #editor .ecode-status{min-height:1.5em;color:var(--gold)}
  </style>`;
  function open(s) {
    let cfg = Object.assign(defaults(),JSON.parse(JSON.stringify(s.cfg)));
    cfg.pyramid ??= .8;
    cfg.terms ??= [];
    cfg.groups = (cfg.groups ?? []).map(g=>({...g,name:g.name||'',share:+g.share||0,culture:Array.isArray(g.culture)?g.culture.slice(0,6):Life.TRAITS.map(()=>Math.round(Math.random()*100)/100),terms:g.terms||[]}));
    cfg.profiles??=[];cfg.spawns??=[];
    const traits={coop:'Cooperação',fraud:'Trapaça',loyal:'Lealdade a normas e pactos',copy:'Retribuir a conduta do parceiro',trade:'Comprar para revender',claim:'Reivindicar propriedade',explore:'Explorar o mapa em busca do novo',invent:'Inventar e experimentar',discipline:'Disciplina para planos de longo prazo'};
    const behaviorTraits={parochialism:'Altruismo dentro do grupo',inequityAlpha:'Aversao a receber menos (alfa)',inequityBeta:'Aversao a receber mais (beta)',strongReciprocity:'Reciprocidade forte',riskAversion:'Aversao ao risco',discountRate:'Impaciencia temporal'};
    const inequity=k=>k==='inequityAlpha'||k==='inequityBeta';
    function behaviorFields(r,i){
      return '<details><summary>Preferencias sociais e risco</summary><div class="egrid">'+Object.entries(behaviorTraits).map(([k,n])=>{
        const raw=inequity(k),limit=raw?2:100,step=raw?'.1':'1',v=r[k]==null?'':raw?r[k]:Math.round(r[k]*100);
        return '<label>'+n+(raw?' (0–2)':' (%)')+'<input type="number" min="0" max="'+limit+'" step="'+step+'" placeholder="Automatico" data-dist="profiles" data-index="'+i+'" data-prop="'+k+'" value="'+v+'"></label>';
      }).join('')+'</div></details>';
    }
    function adaptation(list,i){
      const a=cfg[list][i].adapt;
      return '<details><summary>Adaptação ao ambiente</summary><p>Deixe em branco para usar o bioma de origem. Valores do ponto têm prioridade sobre o perfil. Cada pessoa pode variar até 20 pontos percentuais.</p><div class="egrid">'+
        Object.entries({cold:'Frio',heat:'Calor',wet:'Umidade',alt:'Altitude'}).map(([k,n])=>
          '<label>'+n+' (%)<input type="number" min="0" max="100" placeholder="Automático" data-dist="'+list+'" data-index="'+i+'" data-prop="adapt" data-adapt="'+k+'" value="'+(a?.[k]==null?'':Math.round(100*a[k]))+'"></label>').join('')+'</div></details>';
    }
    function percentage(list,i,key,label){
      const v=Math.round(100*(cfg[list][i][key]??.5));
      return '<label>'+label+' (%)<input type="number" min="0" max="100" value="'+v+'" data-dist="'+list+'" data-index="'+i+'" data-prop="'+key+'"></label>';
    }
    function allocationError(source=cfg){
      const sum=rows=>rows.reduce((n,r)=>n+r.share,0);
      if(sum(source.profiles)>1.000001||sum(source.spawns)>1.000001)return 'O total de perfis e o total de pontos devem ficar, cada um, em até 100%.';
      for(const k of ['profile','group'])for(const [i,row] of source[k+'s'].entries()){
        if(sum(source.spawns.filter(sp=>sp[k]===i))>row.share+.000001)return 'A parcela reservada nos pontos ultrapassa a disponível para '+(row.name||(k==='group'?'grupo ':'perfil ')+(i+1))+'.';
      }
      return '';
    }
    function detach(key,i){
      for(const sp of cfg.spawns)if(sp[key]>=i)sp[key]=sp[key]===i?-1:sp[key]-1;
    }
    const isObject=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
    function parseConfigCode(text){
      let input;
      try{input=JSON.parse(text)}catch(error){throw new Error('JSON inválido: '+error.message)}
      if(!isObject(input))throw new Error('Cole um objeto JSON com a configuração inicial.')
      const next=Object.assign(defaults(),input);
      if(typeof next.seed!=='string'||!next.seed.trim())throw new Error('A semente precisa ser um texto não vazio.')
      if(!Number.isInteger(next.population)||next.population<2||next.population>120)throw new Error('"population" precisa ser um inteiro de 2 a 120.')
      if(!Number.isInteger(next.funds)||next.funds<1||next.funds>10)throw new Error('"funds" precisa ser um inteiro de 1 a 10.')
      if(!Number.isFinite(next.mapSize)||next.mapSize<1||next.mapSize>4)throw new Error('"mapSize" precisa estar entre 1 e 4.')
      for(const key of ['terms','groups','profiles','spawns'])if(!Array.isArray(next[key]))throw new Error('"'+key+'" precisa ser uma lista.')
      for(const key of ['terms','groups','profiles','spawns'])if(!Array.isArray(next[key]))throw new Error('"'+key+'" precisa ser uma lista.')
      const checkRules=(rows,label)=>{if(rows.some(rule=>!isObject(rule)||typeof rule.action!=='string'))throw new Error('Cada '+label+' precisa ser um objeto com "action" em texto.');if(rows.some(rule=>!Object.prototype.hasOwnProperty.call(Social.RULES,rule.action)))throw new Error('Há uma norma desconhecida em '+label+'. Confira o nome em "action".')};
      checkRules(next.terms,'norma');
      next.groups=next.groups.map((group,i)=>{
        if(!isObject(group))throw new Error('O grupo '+(i+1)+' precisa ser um objeto.')
        const culture=group.culture??Life.TRAITS.map(()=>.5),terms=group.terms??[];
        if(!Array.isArray(culture)||culture.length!==6||culture.some(value=>!Number.isFinite(value)||value<0||value>1))throw new Error('A cultura do grupo '+(i+1)+' precisa ter seis valores entre 0 e 1.')
        if(!Array.isArray(terms))throw new Error('As normas do grupo '+(i+1)+' precisam ser uma lista.')
        checkRules(terms,'norma do grupo');
        return {...group,name:group.name||'',share:group.share??0,culture,terms};
      });
      next.profiles=next.profiles.map((profile,i)=>{
        if(!isObject(profile))throw new Error('O perfil '+(i+1)+' precisa ser um objeto.')
        const normalized={...profile,name:profile.name||'',share:profile.share??0};
        for(const key of Object.keys(traits))normalized[key]=profile[key]??.5;
        return normalized;
      });
      next.spawns=next.spawns.map(point=>isObject(point)?{...point,x:point.x??.5,y:point.y??.5,share:point.share??0,profile:point.profile??-1,group:point.group??-1}:point);
      next.groups.forEach((group,i)=>Partida.confere(group,i));
      for(const group of next.groups)if(!Number.isFinite(group.share)||group.share<0||group.share>1)throw new Error('A parcela de cada grupo precisa estar entre 0 e 1.')
      for(const profile of next.profiles){
        if(!Number.isFinite(profile.share)||profile.share<0||profile.share>1)throw new Error('A parcela de cada perfil precisa estar entre 0 e 1.')
        for(const key of Object.keys(traits))if(!Number.isFinite(profile[key])||profile[key]<0||profile[key]>1)throw new Error('O traço "'+key+'" do perfil precisa estar entre 0 e 1.')
        if(profile.boldness!=null&&(!Number.isFinite(profile.boldness)||profile.boldness<0||profile.boldness>1))throw new Error('Ousadia do perfil precisa estar entre 0 e 1.');
        for(const key of Object.keys(behaviorTraits))if(profile[key]!=null&&(!Number.isFinite(profile[key])||profile[key]<0||profile[key]>(inequity(key)?2:1)))throw new Error('Preferencia social fora da faixa: '+key);
        if(profile.initialFood!=null&&(!Number.isFinite(profile.initialFood)||profile.initialFood<0||profile.initialFood>8))throw new Error('Reserva inicial precisa estar entre 0 e 8.');
      }
      for(const [i,point] of next.spawns.entries()){
        if(!isObject(point))throw new Error('O ponto '+(i+1)+' precisa ser um objeto.')
        for(const key of ['x','y','share'])if(!Number.isFinite(point[key])||point[key]<0||point[key]>1)throw new Error('"'+key+'" do ponto '+(i+1)+' precisa estar entre 0 e 1.')
        for(const key of ['profile','group'])if(!Number.isInteger(point[key])||point[key]<-1||point[key]>=(key==='profile'?next.profiles:next.groups).length)throw new Error('"'+key+'" do ponto '+(i+1)+' precisa ser -1 ou o índice de um '+(key==='profile'?'perfil':'grupo')+' existente.')
      }
      const allocation=allocationError(next);if(allocation)throw new Error(allocation)
      return next;
    }
    function applyConfigCode(){
      let next;
      try{next=parseConfigCode(configCode)}catch(error){configMessage=error.message;return false}
      cfg=next;activePreset='';presetAltered=false;migrate();configCode=JSON.stringify(cfg,null,2);configDirty=false;
      configMessage='Configuração válida e aplicada ao formulário.';return true;
    }
    let advancedQuery='';const advancedOpen=new Set();
    let tab=0, activePreset='', presetName='', presetAltered=false, configCode=JSON.stringify(cfg,null,2), configDirty=false, configMessage='';
    const body=openModal('Nova simulação',css+'<div id="editor"></div>',780);
    const el=body.querySelector('#editor');
    const title=(name,info)=>`<h2>${name}</h2><p>${info}</p>`;
    const card=(label,control,help='')=>`<label class="ecard"><strong>${label}</strong>${control}${help?'<small>'+help+'</small>':''}</label>`;
    function show(v,mult){return Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2})+(mult?'×':'%')}
    function fieldHTML(field){
      const {key,name,help,type,unit,min,max,step}=field,value=CatalogoMenu.value(cfg,field);
      if(type==='toggle')return card(esc(name),'<span><input type="checkbox" data-key="'+key+'" '+(CatalogoMenu.checked(field,value)?'checked':'')+'> Ligado</span>',esc(help||''));
      if(type==='optional')return card(esc(name),'<input data-key="'+key+'" data-optional="1" type="number" min="'+min+'" max="'+max+'" step="'+step+'" placeholder="Automático" value="'+(value==null?'':Number(value))+'">',esc(help||''));
      if(type==='number')return card(esc(name),'<input data-key="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" required value="'+Number(value)+'">',esc(help||''));
      const scale=unit==='%'?100:1;
      return '<label class="ecard"><span class="erow"><strong>'+esc(name)+'</strong><output>'+show(value*scale,scale===1)+'</output></span><input data-key="'+key+'" data-scale="'+scale+'" type="range" min="'+min*scale+'" max="'+max*scale+'" step="'+step*scale+'" value="'+value*scale+'">'+(help?'<small>'+esc(help)+'</small>':'')+'</label>';
    }
    function fieldGrid(tab,filter=()=>true){
      const fields=CatalogoMenu.all().filter(f=>f.type!=='seed'&&f.tab===tab&&filter(f)&&(f.key!=='funds'||!cfg.spawns.some(p=>p.share>0)));
      return '<div class="egrid">'+fields.map(fieldHTML).join('')+'</div>';
    }
    const searchText=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    function advancedHTML(){
      const search='<label class="ecard"><strong>Buscar mecanismo ou parâmetro</strong><input id="advanced-search" type="search" placeholder="Ex.: caça, fogo, mapa" value="'+esc(advancedQuery)+'"></label>';
      return search+MenuFamilias.families.map(f=>{
        const entries=f.entries.map(([key])=>CatalogoMenu.byKey(key)).filter(Boolean);
        const cards=entries.map(d=>'<div data-advanced-field data-search="'+esc(searchText(d.name+' '+d.key+' '+(d.help||'')+' '+f.name))+'">'+fieldHTML(d)+'</div>').join('');
        return '<details class="erule" data-advanced-family="'+f.id+'" '+(advancedOpen.has(f.id)?'open':'')+'><summary><strong>'+esc(f.name)+'</strong> · '+entries.length+' opções</summary><p>'+esc(f.warning)+'</p><div class="ecode-actions"><button class="secondary" data-family-off="'+f.id+'">Desligar família</button><button class="secondary" data-family-reset="'+f.id+'">Restaurar padrão</button></div><div class="egrid">'+cards+'</div></details>';
      }).join('')+'<p role="status" id="advanced-empty" hidden>Nenhum mecanismo corresponde à busca.</p>';
    }
    function filterAdvanced(){
      const query=searchText(advancedQuery.trim()),tokens=query.split(/\s+/).filter(Boolean);let found=0;
      for(const section of el.querySelectorAll('[data-advanced-family]')){
        let matches=0;
        for(const card of section.querySelectorAll('[data-advanced-field]')){
          const show=tokens.every(t=>card.dataset.search.includes(t));card.hidden=!show;if(show)matches++;
        }
        section.hidden=matches===0;found+=matches;
        if(query&&matches)section.open=true;
      }
      const empty=el.querySelector('#advanced-empty');if(empty)empty.hidden=found>0;
    }
    const options=(dict,current)=>Object.entries(dict).map(([key,val])=>`<option value="${key}" ${String(current)===key?'selected':''}>${val}</option>`).join('');
    // ---------- Normas e condições ("quando") ----------
    const FRAC=['aid','give','deposit','guard','tribute','rent','care','fundcap','fundmin'];
    // Todas as normas que o motor conhece (Social.RULES), não só as que já tinham rótulo aqui: assim nenhuma norma nova fica de fora.
    // Proibições e obrigações aparecem em grupos separados, e cada proibição mostra a obrigação que faz o contrário (Conduct.MIRROR).
    const NEGATIVE=new Set(['fundcap','fundmin','respect','nofire','exclusive','endogamy','peace','noassault','nosteal','nooutgroupraid','nooutgroupassault','nofundraid','quota','lowfish','market','boycott','secret','noclaimself','nogclaim','grespect','noflagpull','nocare','nocavetake','nocavesettle','nocaveseal','nocavemine','nobeartrap','nocavehost']);
    const HIDDEN=new Set(['composed','access','property']);
    const actionLabels=()=>{
      const all={...labels.action};
      for(const [k,v] of Object.entries(Social.RULES))if(!all[k]&&!HIDDEN.has(k)){try{all[k]=v.label(.1,'all')}catch(e){all[k]=k}}
      return all;
    };
    const actionOptions=current=>{
      const all=actionLabels(),neg=[],pos=[];
      for(const k of Object.keys(all))(NEGATIVE.has(k)?neg:pos).push(k);
      const opt=k=>`<option value="${k}" ${current===k?'selected':''}>${esc(all[k])}</option>`;
      return `<optgroup label="Proibições (não fazer)">${neg.map(opt).join('')}</optgroup><optgroup label="Obrigações e deveres (fazer)">${pos.map(opt).join('')}</optgroup>`;
    };
    const oppositeNote=k=>{const o=typeof Conduct!=='undefined'?Conduct.opposite(k):null;const all=actionLabels();return o&&all[o]?`<small>O contrário: ${esc(all[o])}</small>`:''};
    // Antigos controles gerais (contribuição, reciprocidade, guarda) viram normas iniciais comuns, que aparecem na lista e podem ser editadas.
    const LEGACY={contribution:'deposit',reciprocity:'aid',protection:'guard'};
    function migrate(){
      cfg.terms??=[];
      for(const [key,action] of Object.entries(LEGACY)){
        if(cfg[key]>0&&!cfg.terms.some(t=>t.action===action&&(t.when||'always')==='always'&&!t.cond))cfg.terms.push({when:'always',action,resource:'all',fund:-1,frac:cfg[key]});
        cfg[key]=0;
      }
      // Configuração antiga por fundo (limite de saque, contribuição mínima) vira norma inicial comum.
      const fr=(cfg.fundRules||[]).find(r=>r&&((r.cap??1)<1||(r.min??0)>0));
      if(fr){
        if((fr.cap??1)<1&&!cfg.terms.some(t=>t.action==='fundcap'))cfg.terms.push({when:'always',action:'fundcap',resource:'all',fund:-1,frac:fr.cap});
        if((fr.min??0)>0&&!cfg.terms.some(t=>t.action==='fundmin'))cfg.terms.push({when:'always',action:'fundmin',resource:'all',fund:-1,frac:fr.min});
      }
      delete cfg.fundRules;
    }
    migrate();
    const termAt=k=>{const p=k.split(':').map((x,i)=>i?+x:x);return p[0]==='g'?cfg.groups[p[1]]?.terms[p[2]]:cfg.terms[p[1]]};
    // Converte o "quando" antigo (safe, need, low) para a gramática nova.
    const upgrade=r=>{if(!r.cond&&r.when&&r.when!=='always'&&Cond.LEGACY[r.when])r.cond=JSON.parse(JSON.stringify(Cond.LEGACY[r.when]));r.when='always';return r};
    const atomDefault=()=>({f:'comida',cmp:'<',v:3});
    function condRow(k,t,ci){
      const F=Cond.FACTS[t.f]||Cond.FACTS.comida;
      const facts=Object.fromEntries(Object.entries(Cond.FACTS).map(([id,x])=>[id,x.label]));
      const at=`data-tk="${k}" data-ci="${ci}"`;
      let cmp,val;
      if(F.type==='bool'){cmp=`<select ${at} data-cf="truth">${options({1:'é verdade',0:'não é verdade'},(t.cmp!=='!=')===(+t.v===1)?'1':'0')}</select>`;val=''}
      else if(F.type==='enum'){cmp=`<select ${at} data-cf="cmp">${options({'==':'é','!=':'não é'},t.cmp)}</select>`;val=`<select ${at} data-cf="v">${options(F.values,t.v)}</select>`}
      else{cmp=`<select ${at} data-cf="cmp">${options({'<':'menor que','<=':'até','>':'maior que','>=':'pelo menos','==':'igual a','!=':'diferente de'},t.cmp)}</select>`;
        val=`<input ${at} data-cf="v" type="number" step="any" min="0" max="${F.max*10}" value="${+t.v||0}" aria-label="Valor">`}
      const arg=F.arg?`<select ${at} data-cf="arg">${options(F.arg,t.arg??Object.keys(F.arg)[0])}</select>`:'';
      return `<div class="econd"><select ${at} data-cf="f" aria-label="Fato">${options(facts,t.f)}</select>${arg}${cmp}${val}<button class="secondary" data-cdel="${k}:${ci}" aria-label="Remover condição">✕</button></div>`;
    }
    function condHTML(k,r){
      upgrade(r);
      const c=r.cond;
      if(!c?.items?.length)return `<div class="econdbox"><span>Vale sempre.</span> <button class="secondary" data-cadd="${k}">Adicionar condição (quando)</button></div>`;
      const join=c.items.length>1?`<select data-tk="${k}" data-cf="join" aria-label="Como juntar">${options({all:'todas valem (E)',any:'qualquer uma vale (OU)'},c.join||'all')}</select>`:'';
      return `<div class="econdbox"><div class="erow"><strong>Quando</strong>${join}</div>${c.items.map((t,ci)=>condRow(k,t,ci)).join('')}
        <div class="erow"><small>Vale quando ${Cond.text(c)}.</small><button class="secondary" data-cadd="${k}">+ condição</button></div></div>`;
    }
    function termHTML(k,r,title,removeAttr){
      const plain=!FRAC.includes(r.action),hasRes=['give','deposit'].includes(r.action);
      const fracLabel=r.action==='guard'?'Parcela do trabalho':r.action==='aid'?'Parcela da reserva':'Parcela da produção';
      return `<div class="erule"><div class="erow"><strong>${title}</strong><button class="secondary" ${removeAttr}>Remover</button></div><div class="egrid">
        <label>Norma<select data-tk="${k}" data-field="action">${actionOptions(r.action)}</select>${oppositeNote(r.action)}</label>
        ${hasRes?`<label>Bens<select data-tk="${k}" data-field="resource">${options(labels.resource,r.resource||'all')}</select></label>`:''}
        ${plain?'':`<label>${fracLabel}<span class="erow"><input type="range" min="0" max="100" value="${Math.round((r.frac||0)*100)}" data-tk="${k}" data-field="frac"><output>${Math.round((r.frac||0)*100)}%</output></span></label>`}
        </div>${condHTML(k,r)}</div>`;
    }
    // Condições de partida do grupo (partida.js): reservas, fala, saberes, crença, moral e relação com os grupos anteriores.
    function partidaGrupo(g,gi){
      const I=g.inicio||{},at=k=>`data-gi="${gi}" data-gf="${k}"`,pct=(k,v,min,max,txt)=>`<span class="erow"><input type="range" min="${min}" max="${max}" step="5" value="${v}" ${at(k)}><output>${txt(v)}</output></span>`;
      const grade=t=>'<div class="egrid">'+Partida.GRUPO.filter(f=>f.t===t).map(f=>`<label>${f.name}${t==='num'?`<input type="number" min="0" max="${f.max}" step="${f.k==='lanca'?1:.5}" placeholder="Como hoje" value="${I[f.k]??''}" ${at('ini:'+f.k)}>`:pct('ini:'+f.k,Math.round(100*(I[f.k]||0)),-50,50,v=>v+'%')}</label>`).join('');
      return `<details><summary>Reservas, saberes, crença e relações</summary>
        <p>Vale só no início. Em branco ou zero, é como hoje.</p>${grade('num')}<label>Fala de 1 a 5<input type="number" min="1" max="5" step="1" placeholder="Como hoje" value="${I.fala??''}" ${at('ini:fala')}></label></div>
        <p style="margin:10px 0 4px">Técnicas que todos os adultos do grupo já sabem</p><div class="egrid">${Partida.TECNICAS.map(t=>`<label><span><input type="checkbox" style="width:auto" ${(I.tec||[]).includes(t.id)?'checked':''} ${at('tec:'+t.id)}> ${t.name}</span></label>`).join('')}</div>
        <p style="margin:10px 0 4px">Crença e moral, somadas às de cada pessoa</p>${grade('desl')}</div>
        ${gi?'<p style="margin:10px 0 4px">Relação com os outros grupos</p><div class="egrid">'+cfg.groups.slice(0,gi).map((h,i)=>`<label>${esc(h.name||'Grupo '+(i+1))}${pct('rel:'+i,Math.round(100*(g.rel?.[i]||0)),-100,100,relTexto)}</label>`).join('')+'</div>':''}</details>`;
    }
    const relTexto=v=>+v===0?'neutros':(v<0?'rixa ':'aliados ')+Math.abs(v)+'%';
    function mudaPartida(g,f,t){
      const [tipo,k]=f.split(':'),I=g.inicio??={};
      if(tipo==='rel'){const i=+k;g.rel??=[];while(g.rel.length<=i)g.rel.push(0);g.rel[i]=t.value/100;t.nextElementSibling.textContent=relTexto(t.value)}
      else if(tipo==='tec'){const L=new Set(I.tec||[]);t.checked?L.add(k):L.delete(k);if(L.size)I.tec=[...L];else delete I.tec}
      else if(t.type==='range'){if(+t.value)I[k]=t.value/100;else delete I[k];t.nextElementSibling.textContent=t.value+'%'}
      else if(t.value==='')delete I[k];else if(t.validity.valid)I[k]=t.valueAsNumber;
      if(!Object.keys(I).length)delete g.inicio;
    }
    function page(){
      if(tab===0)return title('Início','Escolha os habitantes, o território e as condições de partida.')+
        card('Cenário de partida','<select id="epreset">'+CenariosMenu.html()+'</select>','Os cenários preparam população, território, recursos, grupos e normas. Você pode ajustar tudo depois.')+
        fieldGrid('inicio')+(typeof MenuMundo!=='undefined'?MenuMundo.html(cfg):'')+
        title(CatalogoMenu.byKey('seed').name,CatalogoMenu.byKey('seed').help)+'<div class="eseed"><input id="eseed" aria-label="Semente do mundo" required><button class="secondary" data-do="seed">Sortear semente</button></div>';
      if(tab===1)return title('Mundo','Recursos naturais, fauna, clima e litoral.')+fieldGrid('mundo',f=>!f.more)+'<details><summary>Mais opções do mundo</summary>'+fieldGrid('mundo',f=>f.more)+'</details>';
      if(tab===2)return title('Trabalho e saber','Rendimentos das atividades e aprendizado.')+'<h3>Rendimento por trabalho</h3>'+fieldGrid('trabalho',f=>f.family==='rendimento')+'<h3>Saber e organização do trabalho</h3>'+fieldGrid('trabalho',f=>!['rendimento','tecnica'].includes(f.family))+'<details><summary>Técnicas que todos já sabem</summary><p>Além do que cada um saberia por acaso. Com "Começar sem receitas" ligado, só estas.</p>'+fieldGrid('trabalho',f=>f.family==='tecnica')+'</details>';
      if(tab===3)return title('Temperamento','Influência social, cooperação e conflito.')+fieldGrid('temperamento');
      if(tab===5)return title('Vida','Idades, saúde, reprodução e perigos. Um ano dura 2 minutos simulados; um dia, 5.')+fieldGrid('vida');
      if(tab===9)return title('Cultura e língua','Costumes, diversidade e capacidade de comunicação.')+fieldGrid('cultura');
      if(tab===10)return title('Crença, moral e sagrado','Desloca, para todos, a fé, os fundamentos morais e eixos da religião no início. Cada pessoa continua diferente; tudo em zero é como hoje.')+fieldGrid('crenca');
      if(tab===7){
        const select=(sp,i,key,title)=>'<label>'+title+'<select data-dist="spawns" data-index="'+i+'" data-prop="'+key+'"><option value="-1">Distribuição geral</option>'+
          cfg[key+'s'].map((r,j)=>'<option value="'+j+'" '+(sp[key]===j?'selected':'')+'>'+esc(r.name||title+' '+(j+1))+'</option>').join('')+'</select></label>';
        return title('Perfis de estratégia','Cada parcela é uma porcentagem da população inteira. Os demais habitantes recebem traços variados. Os filhos herdam tendências dos pais com pequenas variações.')+
          cfg.profiles.map((r,i)=>'<div class="erule"><div class="egrid"><label>Nome<input maxlength="40" data-dist="profiles" data-index="'+i+'" data-prop="name" value="'+esc(r.name)+'"></label>'+
          percentage('profiles',i,'share','População')+Object.entries(traits).map(([k,n])=>percentage('profiles',i,k,n)).join('')+
          '<label>Ousadia inicial (%)<input type="number" min="0" max="100" placeholder="Automática" data-dist="profiles" data-index="'+i+'" data-prop="boldness" value="'+(r.boldness==null?'':Math.round(100*r.boldness))+'"></label>'+
          '<label>Reserva inicial (frutas)<input type="number" min="0" max="8" step="any" placeholder="Automática" data-dist="profiles" data-index="'+i+'" data-prop="initialFood" value="'+(r.initialFood??'')+'"></label>'+'</div>'+behaviorFields(r,i)+adaptation('profiles',i)+'<button data-drop="profiles" data-i="'+i+'">Remover perfil</button></div>').join('')+
          '<button class="secondary" data-do="profile">Adicionar perfil</button>'+
          title('Pontos de partida','Indique a distância em porcentagem a partir da esquerda e do topo do mapa. Cada ponto reserva uma parte da população total. Para misturar perfis no mesmo lugar, repita as coordenadas.')+
          cfg.spawns.map((r,i)=>'<div class="erule"><strong>Ponto '+(i+1)+'</strong><div class="egrid">'+percentage('spawns',i,'x','Da esquerda')+percentage('spawns',i,'y','Do topo')+percentage('spawns',i,'share','População')+select(r,i,'profile','Perfil')+select(r,i,'group','Grupo')+
          '</div>'+adaptation('spawns',i)+'<button data-drop="spawns" data-i="'+i+'">Remover ponto</button></div>').join('')+
          '<button class="secondary" data-do="spawn">Adicionar ponto</button><p role="alert" id="allocation"></p>';
      }
      if(tab===8)return title('Avançado','Pesos técnicos e mecanismos opcionais, agrupados em famílias.')+advancedHTML()+title('Configuração inicial em JSON','Cole um objeto JSON completo. Ele preserva parâmetros da simulação, normas, grupos, perfis e pontos de partida. O conteúdo é tratado como dados: nenhum JavaScript é executado.')+
        '<div class="ecode"><label for="econfig-code">Código do cenário</label><textarea id="econfig-code" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="econfig-status"></textarea><div class="ecode-actions"><button class="secondary" data-do="sync-code">Gerar JSON dos valores do formulário</button><button class="secondary" data-do="apply-code">Validar e aplicar</button></div><p class="ecode-status" id="econfig-status" role="status" aria-live="polite"></p><small>seed é texto; population, funds e mapSize respeitam os limites do formulário. Normas usam action. Grupos e perfis têm share de 0 a 1; spawns usam x/y de 0 a 1 e referenciam profile/group por índice, ou -1 para distribuição geral.</small></div>';
      if(tab===6){
        const total=cfg.groups.reduce((v,g)=>v+g.share,0);
        return title('Grupos iniciais','Divida parte dos habitantes em grupos de partida, vizinhos entre si, com cultura e normas próprias. A soma não pode passar de 100%. Quem fica de fora começa sem grupo. Os grupos não são fixos: podem crescer, se fundir, se dividir ou se dissolver.')+
          `<p><strong>${Math.round(total*100)}%</strong> dos habitantes em grupos · ${Math.round((1-total)*100)}% sem grupo</p>`+
          cfg.groups.map((g,gi)=>`<div class="erule"><div class="erow"><strong>Grupo ${gi+1}</strong><button class="secondary" data-gremove="${gi}">Remover grupo</button></div>
            <div class="egrid"><label>Nome<input data-gi="${gi}" data-gf="name" value="${esc(g.name||'')}" maxlength="40"></label>
            <label>Parcela dos habitantes<span class="erow"><input type="range" min="0" max="100" value="${Math.round(g.share*100)}" data-gi="${gi}" data-gf="share"><output>${Math.round(g.share*100)}%</output></span></label></div>
            <p style="margin:10px 0 4px">Cultura de partida</p><div class="egrid">${Life.TRAIT_TEXT.map((n,i)=>`<label>${n}<span class="erow"><input type="range" min="0" max="100" value="${Math.round(g.culture[i]*100)}" data-gi="${gi}" data-gf="cul" data-ci="${i}"><output>${Math.round(g.culture[i]*100)}%</output></span></label>`).join('')}</div>
            <p>Tendências do grupo. 50% mantém o perfil individual.</p><div class="egrid">${percentage('groups',gi,'claim','Reivindicação')}${percentage('groups',gi,'fraud','Trapaça')}</div>
            ${partidaGrupo(g,gi)}
            <p style="margin:10px 0 4px">Normas que valem só para este grupo</p>
            ${g.terms.map((r,ti)=>termHTML('g:'+gi+':'+ti,r,'Norma '+(ti+1),`data-gtremove="${gi}:${ti}"`)).join('')}
            <button class="secondary" data-gtadd="${gi}">Adicionar norma ao grupo</button></div>`).join('')+
          (total<.999?'<button class="secondary" data-do="gadd">Adicionar grupo</button>':'<p>Todos os habitantes já estão em grupos.</p>');
      }
      return title('Normas iniciais','Normas valem para todos desde o início. Ninguém é obrigado a cumpri-las: cada habitante decide num jogo de Nash, pesando a pressão social e a reputação. Normas que deixam de ser seguidas podem desaparecer, e outras podem surgir sozinhas.')+
        cfg.terms.map((r,i)=>termHTML('t:'+i,r,'Norma '+(i+1),`data-remove="${i}"`)).join('')+'<button class="secondary" data-do="add">Adicionar norma</button>'+
        '<p style="margin-top:12px">O <strong>quando</strong> funciona como uma pequena programação: cada condição testa um fato do mundo visto por cada habitante (a própria comida, o vizinho mais pobre, a distância até o fundo, predadores por perto, a estação, a guerra...). A norma só vale para quem está naquela situação naquele momento.</p>';
    }
    function render(){
      const previous=el.querySelectorAll('[data-advanced-family]');if(previous.length){advancedOpen.clear();for(const d of previous)if(d.open)advancedOpen.add(d.dataset.advancedFamily)}
      el.innerHTML='<nav class="etabs" aria-label="Condições iniciais">'+sections.map(([i,n])=>`<button data-tab="${i}" aria-pressed="${tab===i}">${n}</button>`).join('')+'</nav>'+page()+
        '<div class="ebar"><small>A nova simulação substitui a atual.</small><button class="gold" data-do="launch">Iniciar simulação</button></div>';
      if(tab===0)el.querySelector('#eseed').value=cfg.seed;
      if(tab===0)el.querySelector('#epreset').value=activePreset;
      if(tab===0&&typeof MenuMundo!=='undefined')MenuMundo.liga(el,cfg,()=>{syncAdvancedCode();render()});
      if(tab===8)filterAdvanced();
      if(tab===7)el.querySelector('#allocation').textContent=allocationError();
      if(tab===8){el.querySelector('#econfig-code').value=configCode;el.querySelector('#econfig-status').textContent=configMessage}
      if(activePreset){
        const heading=el.querySelector('#editor>h2'),note=document.createElement('p');
        note.className='preset-note';note.textContent=presetAltered?'Alterado a partir de '+presetName+'.':'Cenário '+presetName+'. Você pode ajustar as condições.';
        heading?.after(note);
      }
    }
    function markPreset(){
      if(!activePreset)return;
      presetAltered=true;
      const note=el.querySelector('.preset-note');if(note)note.textContent='Alterado a partir de '+presetName+'.';
    }
    function syncAdvancedCode(){
      if(tab!==8||configDirty)return;
      configCode=JSON.stringify(cfg,null,2);
      el.querySelector('#econfig-code').value=configCode;
    }
    el.oninput=e=>{
      const t=e.target,k=t.dataset.key;
      if(t.id==='advanced-search'){advancedQuery=t.value;filterAdvanced();return}
      if(t.id!=='epreset')markPreset();
      if(t.id==='econfig-code'){configCode=t.value;configDirty=true;configMessage='';const status=el.querySelector('#econfig-status');if(status)status.textContent='';return}
      if(t.dataset.dist){
        const prop=t.dataset.prop;
        const row=cfg[t.dataset.dist][+t.dataset.index],value=Math.min(100,Math.max(0,+t.value))/100;
        if(prop==='adapt'){
          row.adapt={...row.adapt};
          if(t.value==='')delete row.adapt[t.dataset.adapt];else row.adapt[t.dataset.adapt]=value;
          if(!Object.keys(row.adapt).length)delete row.adapt;
        }else if(Object.hasOwn(behaviorTraits,prop)){if(t.value==='')delete row[prop];else if(t.validity.valid)row[prop]=inequity(prop)?t.valueAsNumber:value}
        else if(prop==='boldness'||prop==='initialFood'){if(t.value==='')delete row[prop];else if(t.validity.valid)row[prop]=prop==='boldness'?value:t.valueAsNumber}
        else row[prop]=prop==='name'?t.value:t.tagName==='SELECT'?+t.value:value;
        if(tab===7)el.querySelector('#allocation').textContent=allocationError();
        return;
      }
      if(t.dataset.gi!==undefined){
        const g=cfg.groups[+t.dataset.gi],f=t.dataset.gf;
        if(f.includes(':'))mudaPartida(g,f,t);
        else if(f==='name')g.name=t.value;
        else if(f==='share'){
          const others=cfg.groups.reduce((v,x)=>v+(x===g?0:x.share),0);
          g.share=Math.min(t.value/100,Math.max(0,1-others));t.value=Math.round(g.share*100);
          t.nextElementSibling.textContent=Math.round(g.share*100)+'%';
          const p=el.querySelector('h2+p+p strong');if(p){const tot=cfg.groups.reduce((v,x)=>v+x.share,0);p.parentElement.innerHTML='<strong>'+Math.round(tot*100)+'%</strong> dos habitantes em grupos · '+Math.round((1-tot)*100)+'% sem grupo'}
        }else if(f==='cul'){g.culture[+t.dataset.ci]=t.value/100;t.nextElementSibling.textContent=t.value+'%'}
        return;
      }
      if(t.dataset.tk!==undefined){
        const r=termAt(t.dataset.tk);if(!r)return;
        if(t.dataset.field==='frac'){r.frac=t.value/100;t.nextElementSibling.textContent=t.value+'%'}
        // Valor numérico de uma condição: atualiza sem redesenhar, para não perder o foco.
        if(t.dataset.cf==='v'&&t.tagName==='INPUT'&&t.validity.valid){r.cond.items[+t.dataset.ci].v=t.valueAsNumber;const sm=t.closest('.econdbox')?.querySelector('small');if(sm)sm.textContent='Vale quando '+Cond.text(r.cond)+'.'}
        return;
      }
      if(t.id==='eseed')cfg.seed=t.value;
      if(t.type==='number'&&t.validity.valid&&k){if(t.dataset.optional&&t.value==='')delete cfg[k];else cfg[k]=t.valueAsNumber;syncAdvancedCode()}
      if(t.type==='checkbox'&&k){cfg[k]=CatalogoMenu.byKey(k)?.numeric?Number(t.checked):t.checked;syncAdvancedCode()}
      if(t.dataset.sel){if(t.value)cfg[k]=t.value;else delete cfg[k];return}
      if(t.type!=='range')return;
      {
        const obj=cfg;
        obj[k]=t.value/t.dataset.scale;
        t.parentElement.querySelector('output').textContent=show(t.value,t.dataset.scale==='1');
        syncAdvancedCode();
      }
    };
    el.onchange=e=>{
      const t=e.target;
      if(t.id==='epreset'&&!t.value){activePreset='';presetAltered=false;render();return}
      if(t.id==='epreset'&&t.value){
        activePreset=t.value;presetName=t.selectedOptions[0].textContent;presetAltered=false;
        CenariosMenu.apply(cfg,t.value,defaults());
        migrate();
        render();
        const choice=el.querySelector('#epreset');
        choice.value=t.value;
        choice.focus();
      }
      if(t.dataset.tk!==undefined&&t.tagName==='SELECT'){
        const r=termAt(t.dataset.tk);if(!r)return;
        if(t.dataset.field){r[t.dataset.field]=t.value;if(t.dataset.field==='action'&&FRAC.includes(t.value)&&!(r.frac>0))r.frac=.1}
        const cf=t.dataset.cf;
        if(cf==='join')r.cond.join=t.value;
        else if(cf){
          const it=r.cond.items[+t.dataset.ci];
          if(cf==='f'){const F=Cond.FACTS[t.value];it.f=t.value;delete it.arg;if(F.arg)it.arg=Object.keys(F.arg)[0];
            if(F.type==='bool'){it.cmp='==';it.v=1}else if(F.type==='enum'){it.cmp='==';it.v=Object.keys(F.values)[0]}else{it.cmp=it.cmp==='=='||it.cmp==='!='?'<':it.cmp;it.v=Math.round(F.max/4)}}
          else if(cf==='truth'){it.cmp='==';it.v=+t.value}
          else it[cf]=t.value;
        }
        render();return;
      }
    };
    el.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.familyOff||b.dataset.familyReset){markPreset();if(b.dataset.familyOff)MenuFamilias.disable(cfg,b.dataset.familyOff);else MenuFamilias.reset(cfg,b.dataset.familyReset);syncAdvancedCode();render();return}
      if(b.dataset.do==='seed'){markPreset();cfg.seed=newSeed();el.querySelector('#eseed').value=cfg.seed;return}
      const invalid=el.querySelector('input:invalid');if(invalid){invalid.reportValidity();return}
      if(b.dataset.do==='launch'){
        if(tab===8&&configDirty){configCode=el.querySelector('#econfig-code').value;if(!applyConfigCode()){render();return}}
        if(allocationError()){tab=7;render();el.querySelector('#allocation').scrollIntoView();return}
        migrate();
        launch(cfg);return;
      }
      if(b.dataset.do==='sync-code'){configCode=JSON.stringify(cfg,null,2);configDirty=false;configMessage='JSON atualizado com os valores atuais do formulário.';render();return}
      if(b.dataset.do==='apply-code'){configCode=el.querySelector('#econfig-code').value;if(!applyConfigCode()){render();return}render();return}
      if(b.dataset.tab===undefined)markPreset();
      if(b.dataset.tab!==undefined){const nextTab=+b.dataset.tab;if(tab===8)configCode=el.querySelector('#econfig-code').value;if(nextTab===8&&!configDirty){configCode=JSON.stringify(cfg,null,2);configMessage=''}tab=nextTab}
      if(b.dataset.gremove!==undefined){detach('group',+b.dataset.gremove);Partida.tiraGrupo(cfg.groups,+b.dataset.gremove)}
      if(b.dataset.drop){if(b.dataset.drop==='profiles')detach('profile',+b.dataset.i);cfg[b.dataset.drop].splice(+b.dataset.i,1)}
      if(b.dataset.do==='profile')cfg.profiles.push({name:'Perfil '+(cfg.profiles.length+1),share:0,...Object.fromEntries(Object.keys(traits).map(k=>[k,.5]))});
      if(b.dataset.do==='spawn')cfg.spawns.push({x:.5,y:.5,share:0,profile:-1,group:-1});
      if(b.dataset.gtadd!==undefined)cfg.groups[+b.dataset.gtadd].terms.push({when:'always',action:'ritual',resource:'all',fund:-1,frac:.1});
      if(b.dataset.gtremove!==undefined){const [gi,ti]=b.dataset.gtremove.split(':').map(Number);cfg.groups[gi].terms.splice(ti,1)}
      if(b.dataset.do==='gadd'){const left=1-cfg.groups.reduce((v,x)=>v+x.share,0);cfg.groups.push({name:'',share:Math.max(0,Math.min(.3,left)),culture:Life.TRAITS.map(()=>Math.round(Math.random()*100)/100),terms:[]})}
      if(b.dataset.remove!==undefined)cfg.terms.splice(+b.dataset.remove,1);
      if(b.dataset.cadd!==undefined){const r=termAt(b.dataset.cadd);if(r){r.cond??={join:'all',items:[]};r.cond.items.push(atomDefault())}}
      if(b.dataset.cdel!==undefined){const q=b.dataset.cdel.split(':'),ci=+q.pop(),r=termAt(q.join(':'));if(r?.cond){r.cond.items.splice(ci,1);if(!r.cond.items.length)delete r.cond}}
      if(b.dataset.do==='add')cfg.terms.push({when:'always',action:'deposit',resource:'all',fund:-1,frac:.1});
      render();
    };
    render();
  }
  return {open};
})();
