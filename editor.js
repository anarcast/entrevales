const Editor = (() => {
  const sections = ['Território', 'Natureza', 'Trabalho', 'Sociedade', 'Normas', 'Vida e cultura', 'Grupos','Perfis e partida','Código JSON'];
  const labels = {
    action:{deposit:'Contribuir para o fundo local',give:'Partilhar produção com o vizinho mais pobre',aid:'Socorrer quem está sem comida',guard:'Vigiar o fundo local',tribute:'Entregar parte da produção à liderança do grupo',rent:'Repassar parte do que se extrai de recurso alheio',respect:'Não usar recursos protegidos por outra pessoa',boycott:'Boicotar trapaceiros',report:'Contar aos outros quem trapaceou',honor:'Aceitar e honrar marcas de crédito',build:'Ajudar a construir o fundo comum e o abrigo coletivo',ritual:'Reunir-se ao entardecer e oferecer conchas',burn:'Queimar oferendas no fogo',nofire:'Não atear fogo à mata',care:'Dar comida a quem cria os filhos que tem com você',exclusive:'Quem está unido não se deita com outros',endogamy:'Não se unir a gente de fora do grupo',peace:'Não atacar gente do próprio grupo',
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
      for(const group of next.groups)if(!Number.isFinite(group.share)||group.share<0||group.share>1)throw new Error('A parcela de cada grupo precisa estar entre 0 e 1.')
      for(const profile of next.profiles){
        if(!Number.isFinite(profile.share)||profile.share<0||profile.share>1)throw new Error('A parcela de cada perfil precisa estar entre 0 e 1.')
        for(const key of Object.keys(traits))if(!Number.isFinite(profile[key])||profile[key]<0||profile[key]>1)throw new Error('O traço "'+key+'" do perfil precisa estar entre 0 e 1.')
        if(profile.boldness!=null&&(!Number.isFinite(profile.boldness)||profile.boldness<0||profile.boldness>1))throw new Error('Ousadia do perfil precisa estar entre 0 e 1.');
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
      cfg=next;activePreset='';for(const rule of cfg.terms)if(rule.fund>=cfg.funds)rule.fund=-1;migrate();configCode=JSON.stringify(cfg,null,2);configDirty=false;
      configMessage='Configuração válida e aplicada ao formulário.';return true;
    }
    let tab=0, activePreset='', configCode=JSON.stringify(cfg,null,2), configDirty=false, configMessage='';
    const body=openModal('Nova simulação',css+'<div id="editor"></div>',780);
    const el=body.querySelector('#editor');
    const title=(name,info)=>`<h2>${name}</h2><p>${info}</p>`;
    const card=(label,control,help='')=>`<label class="ecard"><strong>${label}</strong>${control}${help?'<small>'+help+'</small>':''}</label>`;
    function range(key,name,help='',mode='mult',max=1,min=0,value=cfg[key]){
      const mult=mode==='mult',scale=mult?1:100;
      const attrs=key==='mapSize'?'min="1" max="4" step=".1"':mult?'min=".2" max="3" step=".05"':`min="${min*scale}" max="${max*scale}" step="1"`;
      return `<label class="ecard"><span class="erow"><strong>${name}</strong><output>${show(value*scale,mult)}</output></span><input data-key="${key}" data-scale="${scale}" type="range" ${attrs} value="${value*scale}">${help?'<small>'+help+'</small>':''}</label>`;
    }
    function show(v,mult){return Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2})+(mult?'×':'%')}
    const num=(key,name,max,min)=>card(name,`<input data-key="${key}" type="number" min="${min}" max="${max}" step="1" required value="${cfg[key]}">`);
    const options=(dict,current)=>Object.entries(dict).map(([key,val])=>`<option value="${key}" ${String(current)===key?'selected':''}>${val}</option>`).join('');
    // ---------- Normas e condições ("quando") ----------
    const FRAC=['aid','give','deposit','guard','tribute','rent','care','fundcap','fundmin'];
    // Todas as normas que o motor conhece (Social.RULES), não só as que já tinham rótulo aqui: assim nenhuma norma nova fica de fora.
    // Proibições e obrigações aparecem em grupos separados, e cada proibição mostra a obrigação que faz o contrário (Conduct.MIRROR).
    const NEGATIVE=new Set(['fundcap','fundmin','respect','nofire','exclusive','endogamy','peace','noassault','nosteal','nooutgroupraid','nooutgroupassault','nofundraid','quota','lowfish','market','boycott','secret','noclaimself','nogclaim','grespect','noflagpull','nocare']);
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
    function page(){
      if(tab===0)return title('Território inicial','Escolha quem habita o vale e quais recursos estarão disponíveis.')+
        card('Cenário de partida','<select id="epreset"><option value="">Escolher um cenário</option><option value="free">Sem regras iniciais</option><option value="aid">Ajuda mútua</option><option value="share">Contribuição ao fundo e partilha da comida</option><option value="scarce">Alta escassez</option><option value="property">Respeito ao que é reivindicado e repasse de parte do que se extrai</option><option value="market">Honrar marcas de crédito e contar quem trapaceia</option><option value="chief">Entrega de parte da produção ao grupo e defesa mútua</option><option value="clans">Dois clãs de costumes diferentes</option><option value="lineage">Uniões exclusivas, endogamia e cuidado dos filhos</option><option value="drought">Seca e migração</option><option value="commons">Fundo comum e pastagens</option><option value="frontier">Fronteira disputada</option><option value="raidprobe">Sondagem de saque e violência</option><option value="trade">Rotas de troca</option><option value="war">Trégua após guerra</option><option value="island">Vale isolado</option></select>','Os cenários preparam população, território, recursos, grupos e normas. Você pode ajustar tudo depois.')+
        '<div class="egrid" style="margin-top:9px">'+num('population','Habitantes',120,2)+num('funds','Clareiras para fundos comuns',10,1)+
        range('scarcityF','Escassez de alimentos','Valores maiores reduzem as árvores frutíferas e toda comida silvestre: raízes, castanhas, cogumelos, mel, ninhos, cardumes e a caça.','pct',.95)+
        range('scarcityW','Escassez de madeira','Valores maiores reduzem o número de árvores de madeira.','pct',.95)+
        range('growth','Regeneração','Ritmo de recuperação dos recursos naturais.')+
        range('scarcityS','Escassez de pedra','Valores maiores reduzem o número de jazidas.','pct',.95)+
        range('spoilage','Perda de frutas','Parcela das reservas perecíveis perdida por minuto simulado. Carne perde mais, grãos bem menos.','pct')+
        '</div><h2>Semente do mundo</h2><p>Use a mesma semente e as mesmas condições para repetir a simulação.</p><div class="eseed"><input id="eseed" aria-label="Semente do mundo" required><button class="secondary" data-do="seed">Sortear semente</button></div>';
      if(tab===1)return title('Natureza','Terra, plantio e animais. A fertilidade de cada lote é desconhecida: os habitantes só a descobrem plantando e colhendo.')+'<div class="egrid">'+
        range('fertility','Fertilidade da terra','Rendimento médio dos lotes. A variação entre lotes continua.')+range('prodG','Rendimento das plantações','Grãos colhidos por lote maduro.')+
        range('wild','Animais selvagens','Quantidade de lobos (perigosos) e javalis (destroem plantações sem cerca).')+range('docile','Animais dóceis','Quantidade de cabras, que podem ser caçadas ou domesticadas.')+
        range('hunting','Eficácia da caça','Chance de abater um animal. Lanças de pedra ajudam mais que as de madeira.')+range('prodS','Extração de pedra','Rendimento da mineração. Picaretas aumentam a extração.')+
        range('mapSize','Tamanho do mapa','Escala do vale, de 1× a 4×. Mapas maiores têm mais biomas (selva, deserto, taiga, savana, pântano, serra...), lagoas, depósitos e animais. A partir de 3× a simulação fica mais lenta.')+
        range('ecology','Pressão ecológica','Ritmo de reprodução dos animais e quanto o uso pesa sobre o solo, cardumes, juncais e trigais. Os animais comem o pasto do bioma, passam fome, envelhecem e herdam o temperamento dos pais.')+
        range('climate','Rigor do clima','Força das estações, das secas, tempestades, geadas e ondas de calor. Cada bioma tem seu regime de chuva e temperatura.')+
        range('disease','Doenças','Chance de infecções, disenteria, febres, gripe, vermes e envenenamentos. Os remédios eficazes são diferentes em cada mundo e precisam ser descobertos.')+
        range('cuisine','Culinária','Quanto pesam o gosto, a tradição e a nutrição na escolha de cozinhar. Os pratos não estão definidos: surgem das combinações que as pessoas tentam.')+
        range('innovation','Inovação técnica','Frequência com que alguém tenta combinar recursos de um jeito novo e chance de dar certo.')+'</div>';
      if(tab===2)return title('Trabalho e produção','Ajuste o rendimento, o esforço e os efeitos de trabalhar em grupo.')+'<div class="egrid">'+
        range('rho','Reprodução do trabalho','Parcela da capacidade de trabalho usada para repor o próprio esforço. Mais alta, cada hora de trabalho gasta mais energia e sobra menos excedente.','pct',.95,.05)+
        range('prodF','Colheita de frutas','Rendimento do trabalho de coleta de frutas.')+range('prodW','Coleta de madeira','Rendimento do trabalho de coleta de madeira.')+range('prodK','Fabricação de ferramentas','Rendimento do trabalho de fabricação.')+
        range('utility','Utilidade dos bens','Peso do benefício esperado ao escolher uma atividade.')+range('disutility','Custo do esforço','Peso do esforço na escolha da atividade.')+
        range('crowding','Congestionamento','Intensidade da competição pelo mesmo local de trabalho.')+range('collective','Trabalho coletivo','Benefício da presença de outros agentes na produção.')+'</div>';
      if(tab===3)return title('Convivência','Defina os compromissos de partida e como os habitantes avaliam as escolhas alheias.')+'<div class="egrid">'+
        range('altruism','Altruísmo','Peso do bem-estar dos vizinhos.')+range('pressure','Pressão social','Influência das expectativas do grupo.')+
        range('gossip','Circulação de informação','Quanto os habitantes repassam o que sabem sobre quem cumpre e quem trapaceia.')+range('punishment','Disposição para punir','Peso do medo de sanções (boicote, retaliação) ao decidir romper um acordo.')+
        range('war','Belicosidade','Facilidade com que rixas entre grupos viram guerra declarada.')+range('institutions','Instituições','Ritmo com que se formam deferência, multas, banquetes, mercados e votos locais.')+
        num('trail','Passagens para abrir trilha',600,20)+
        card('Regras emergentes',`<span><input type="checkbox" data-key="evolve" ${cfg.evolve?'checked':''}> Permitir novas regras</span>`,'Os encontros podem dar origem a novos compromissos.')+
''+'</div>';
      if(tab===5)return title('Vida e cultura','Os habitantes nascem, crescem, se unem, têm filhos e morrem. Cada um carrega traços culturais que se espalham, se misturam e geram estranhamento. Um ano dura 2 minutos simulados; um dia, 5.')+'<div class="egrid">'+
        range('pyramid','Variedade de idades iniciais','Distribui os fundadores entre 15 e 65 anos para evitar envelhecimento em uma unica leva. Zero usa a distribuicao antiga, mais jovem.','pct',1,0)+
        range('fecundity','Fecundidade','Chance de gravidez em cada encontro consentido entre adultos férteis.')+range('mortality','Mortalidade','Peso da velhice, do parto e de outros riscos.')+
        range('nightDanger','Perigo da noite','Quantos lobos a mais saem da mata ao anoitecer.')+range('fireSpread','Propagação do fogo','Velocidade com que um incêndio passa de árvore em árvore, e frequência de raios.')+
        range('drift','Propagação cultural','Quanto cada encontro aproxima os costumes de quem se parece.')+range('conformity','Conformidade','Pressão para se parecer com os mais próximos e com o próprio grupo.')+
        range('diversity','Diversidade cultural','Variação inicial dos costumes e ritmo de inovação.')+range('learning','Aprendizado','Quanto cada um ajusta o que faz pelo sucesso que teve antes.')+
        range('specialization','Especialização','Ganho de produtividade com a prática repetida da mesma atividade.')+
        num('languages','Línguas iniciais',8,1)+range('langDrift','Mudança das línguas','Velocidade com que as falas mudam ao acaso e se aproximam entre quem conversa.')+'</div>';
      if(tab===7){
        const select=(sp,i,key,title)=>'<label>'+title+'<select data-dist="spawns" data-index="'+i+'" data-prop="'+key+'"><option value="-1">Distribuição geral</option>'+
          cfg[key+'s'].map((r,j)=>'<option value="'+j+'" '+(sp[key]===j?'selected':'')+'>'+esc(r.name||title+' '+(j+1))+'</option>').join('')+'</select></label>';
        return title('Perfis de estratégia','Cada parcela é uma porcentagem da população inteira. Os demais habitantes recebem traços variados. Os filhos herdam tendências dos pais com pequenas variações.')+
          cfg.profiles.map((r,i)=>'<div class="erule"><div class="egrid"><label>Nome<input maxlength="40" data-dist="profiles" data-index="'+i+'" data-prop="name" value="'+esc(r.name)+'"></label>'+
          percentage('profiles',i,'share','População')+Object.entries(traits).map(([k,n])=>percentage('profiles',i,k,n)).join('')+
          '<label>Ousadia inicial (%)<input type="number" min="0" max="100" placeholder="Automática" data-dist="profiles" data-index="'+i+'" data-prop="boldness" value="'+(r.boldness==null?'':Math.round(100*r.boldness))+'"></label>'+
          '<label>Reserva inicial (frutas)<input type="number" min="0" max="8" step="any" placeholder="Automática" data-dist="profiles" data-index="'+i+'" data-prop="initialFood" value="'+(r.initialFood??'')+'"></label>'+'</div>'+adaptation('profiles',i)+'<button data-drop="profiles" data-i="'+i+'">Remover perfil</button></div>').join('')+
          '<button class="secondary" data-do="profile">Adicionar perfil</button>'+
          title('Pontos de partida','Indique a distância em porcentagem a partir da esquerda e do topo do mapa. Cada ponto reserva uma parte da população total. Para misturar perfis no mesmo lugar, repita as coordenadas.')+
          cfg.spawns.map((r,i)=>'<div class="erule"><strong>Ponto '+(i+1)+'</strong><div class="egrid">'+percentage('spawns',i,'x','Da esquerda')+percentage('spawns',i,'y','Do topo')+percentage('spawns',i,'share','População')+select(r,i,'profile','Perfil')+select(r,i,'group','Grupo')+
          '</div>'+adaptation('spawns',i)+'<button data-drop="spawns" data-i="'+i+'">Remover ponto</button></div>').join('')+
          '<button class="secondary" data-do="spawn">Adicionar ponto</button><p role="alert" id="allocation"></p>';
      }
      if(tab===8)return title('Configuração inicial em JSON','Cole um objeto JSON completo. Ele preserva parâmetros da simulação, normas, grupos, perfis e pontos de partida. O conteúdo é tratado como dados: nenhum JavaScript é executado.')+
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
      el.innerHTML='<nav class="etabs" aria-label="Condições iniciais">'+sections.map((n,i)=>`<button data-tab="${i}" aria-pressed="${tab===i}">${n}</button>`).join('')+'</nav>'+page()+
        '<div class="ebar"><small>A nova simulação substitui a atual.</small><button class="gold" data-do="launch">Iniciar simulação</button></div>';
      if(tab===0)el.querySelector('#eseed').value=cfg.seed;
      if(tab===0)el.querySelector('#epreset').value=activePreset;
      if(tab===7)el.querySelector('#allocation').textContent=allocationError();
      if(tab===8){el.querySelector('#econfig-code').value=configCode;el.querySelector('#econfig-status').textContent=configMessage}
      if(activePreset&&(tab===4||tab===6)){for(const control of el.querySelectorAll('input,select,button'))if(!control.dataset.tab&&control.dataset.do!=='launch')control.disabled=true;const heading=el.querySelector('#editor>h2');const note=document.createElement('p');note.className='preset-note';note.textContent='Estas regras e grupos pertencem ao preset. Escolha outro cenário para substituí-los.';heading?.after(note)}
    }
    el.oninput=e=>{
      const t=e.target,k=t.dataset.key;
      if(t.id==='econfig-code'){configCode=t.value;configDirty=true;configMessage='';const status=el.querySelector('#econfig-status');if(status)status.textContent='';return}
      if(t.dataset.dist){
        const prop=t.dataset.prop;
        const row=cfg[t.dataset.dist][+t.dataset.index],value=Math.min(100,Math.max(0,+t.value))/100;
        if(prop==='adapt'){
          row.adapt={...row.adapt};
          if(t.value==='')delete row.adapt[t.dataset.adapt];else row.adapt[t.dataset.adapt]=value;
          if(!Object.keys(row.adapt).length)delete row.adapt;
        }else if(prop==='boldness'||prop==='initialFood'){if(t.value==='')delete row[prop];else if(t.validity.valid)row[prop]=prop==='boldness'?value:t.valueAsNumber}
        else row[prop]=prop==='name'?t.value:t.tagName==='SELECT'?+t.value:value;
        if(tab===7)el.querySelector('#allocation').textContent=allocationError();
        return;
      }
      if(t.dataset.gi!==undefined){
        const g=cfg.groups[+t.dataset.gi],f=t.dataset.gf;
        if(f==='name')g.name=t.value;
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
      if(t.type==='number'&&t.validity.valid)cfg[k]=t.valueAsNumber;
      if(t.type==='checkbox')cfg[k]=t.checked;
      if(t.dataset.sel){if(t.value)cfg[k]=t.value;else delete cfg[k];return}
      if(t.type!=='range')return;
      {
        const obj=cfg;
        obj[k]=t.value/t.dataset.scale;
        t.parentElement.querySelector('output').textContent=show(t.value,t.dataset.scale==='1');
      }
    };
    el.onchange=e=>{
      const t=e.target;
      if(t.id==='epreset'&&t.value){
        activePreset=t.value;
        const base=defaults();
        const seed=cfg.seed;for(const k of Object.keys(cfg))delete cfg[k];Object.assign(cfg,JSON.parse(JSON.stringify(base)),{seed});
        cfg.profiles=[];cfg.spawns=[];
        cfg.scarcityF=t.value==='scarce'?.8:base.scarcityF;
        cfg.scarcityW=t.value==='scarce'?.75:base.scarcityW;
        cfg.terms=[];
        cfg.contribution=t.value==='share'?.35:0;
        cfg.reciprocity=t.value==='aid'?.25:0;
        cfg.protection=0;
        for(const k of ['pressure','gossip','punishment','fertility'])cfg[k]=base[k];
        cfg.groups=[];
        if(t.value==='property'){cfg.population=54;cfg.funds=5;cfg.mapSize=2.5;cfg.terms=[{when:'always',action:'respect',resource:'all',fund:-1,frac:0},{when:'always',action:'rent',resource:'all',fund:-1,frac:.2},{when:'always',action:'replant',resource:'all',fund:-1,frac:0}];cfg.pressure=1.3;cfg.fertility=1.3;cfg.scarcityF=.6;cfg.groups=[{name:'Grupo das terras',share:.45,culture:[.55,.55,.45,.45,.75,.35],terms:[{action:'respect',resource:'all',frac:0},{action:'rent',resource:'all',frac:.18}]},{name:'Lavradores',share:.4,culture:[.65,.35,.7,.6,.55,.3],terms:[{action:'replant',resource:'all',frac:0}]}]}
        if(t.value==='market'){cfg.population=56;cfg.funds=6;cfg.mapSize=2.7;cfg.gossip=1.6;cfg.punishment=1.4;cfg.institutions=1.25;cfg.terms=[{when:'always',action:'honor',resource:'all',fund:-1,frac:0},{when:'always',action:'report',resource:'all',fund:-1,frac:0},{when:'always',action:'market',resource:'all',fund:-1,frac:0}];cfg.groups=[{name:'Feirantes',share:.32,culture:[.5,.45,.6,.55,.5,.85],terms:[{action:'honor',resource:'all',frac:0},{action:'report',resource:'all',frac:0}]},{name:'Artesãos',share:.34,culture:[.4,.65,.5,.75,.45,.65],terms:[{action:'secret',resource:'all',frac:0}]},{name:'Produtores',share:.34,culture:[.7,.4,.65,.35,.7,.4],terms:[{action:'give',resource:'food',frac:.1}]}]}
        if(t.value==='chief'){cfg.population=58;cfg.funds=5;cfg.pressure=1.3;cfg.institutions=1.3;cfg.contribution=.15;cfg.groups=[{name:'Grupo central',share:.2,culture:[.6,.55,.5,.45,.75,.45],terms:[{action:'tribute',resource:'all',frac:.12},{action:'defend',resource:'all',frac:0}]},{name:'Aldeias do entorno',share:.68,culture:[.55,.5,.65,.5,.55,.35],terms:[{action:'tribute',resource:'all',frac:.1},{action:'peace',resource:'all',frac:0}]}];cfg.terms=[{when:'always',action:'tribute',resource:'all',fund:-1,frac:.12},{when:'always',action:'boycott',resource:'all',fund:-1,frac:0},{when:'always',action:'defend',resource:'all',fund:-1,frac:0}]}
        if(t.value==='aid'){cfg.population=52;cfg.funds=7;cfg.collective=1.2;cfg.reciprocity=.35;cfg.terms=[{when:'need',action:'aid',resource:'all',fund:-1,frac:.22},{when:'safe',action:'give',resource:'food',fund:-1,frac:.12}];cfg.groups=[{name:'Vizinhos do Vale',share:.65,culture:[.7,.4,.8,.55,.6,.3],terms:[{action:'aid',resource:'all',frac:.2},{action:'care',resource:'all',frac:.15}]}]}
        if(t.value==='share'){cfg.population=60;cfg.funds=8;cfg.collective=1.3;cfg.contribution=.3;cfg.reciprocity=.35;cfg.terms=[{when:'low',action:'deposit',resource:'food',fund:0,frac:.2},{when:'need',action:'give',resource:'food',fund:-1,frac:.18},{when:'always',action:'guard',resource:'all',fund:0,frac:.08}];cfg.groups=[{name:'Comunidade da Clareira',share:.7,culture:[.75,.35,.8,.5,.6,.3],terms:[{action:'deposit',resource:'food',frac:.15},{action:'build',resource:'all',frac:0}]}]}
        if(t.value==='free'){cfg.population=48;cfg.funds=6;cfg.contribution=0;cfg.reciprocity=0;cfg.groups=[];cfg.terms=[]}
        if(t.value==='drought'){cfg.population=56;cfg.funds=4;cfg.mapSize=2.8;cfg.scarcityF=.82;cfg.scarcityW=.42;cfg.fertility=.7;cfg.growth=.85;cfg.climate=1.35;cfg.disease=1.15;cfg.pressure=1.35;cfg.groups=[{name:'Gente do Rio',share:.42,culture:[.8,.35,.75,.5,.6,.25],terms:[{action:'aid',resource:'all',frac:.22}]},{name:'Povo da Serra',share:.36,culture:[.35,.7,.45,.65,.4,.55],terms:[{action:'peace',resource:'all',frac:0},{action:'give',resource:'food',frac:.12}]}]}
        if(t.value==='commons'){cfg.population=60;cfg.funds=8;cfg.mapSize=2.5;cfg.scarcityF=.38;cfg.scarcityW=.5;cfg.collective=1.35;cfg.institutions=1.4;cfg.contribution=.18;cfg.reciprocity=.2;cfg.terms=[{when:'low',action:'deposit',resource:'food',fund:0,frac:.16},{when:'always',action:'guard',resource:'all',fund:0,frac:.08},{when:'always',action:'quota',resource:'all',fund:-1,frac:0},{when:'always',action:'build',resource:'all',fund:-1,frac:0}];cfg.groups=[{name:'Moradores do Vale',share:.68,culture:[.72,.4,.72,.55,.62,.35],terms:[{action:'deposit',resource:'food',frac:.12},{action:'build',resource:'all',frac:0}]}]}
        if(t.value==='raidprobe'){cfg.population=48;cfg.funds=4;cfg.mapSize=1.4;cfg.scarcityF=.78;cfg.scarcityW=.5;cfg.growth=.7;cfg.war=2;cfg.pressure=1.1;cfg.punishment=.9;cfg.raidOpp=1.5;cfg.languages=2;cfg.wild=.65}
        if(t.value==='frontier'){cfg.population=64;cfg.funds=5;cfg.mapSize=3;cfg.scarcityF=.55;cfg.wild=1.3;cfg.docile=.8;cfg.pressure=1.35;cfg.protection=.3;cfg.war=1.35;cfg.groups=[{name:'Povo do Leste',share:.42,culture:[.3,.8,.4,.6,.35,.55],terms:[{action:'defend',resource:'all',frac:0},{action:'peace',resource:'all',frac:0}]},{name:'Povo do Oeste',share:.42,culture:[.65,.35,.7,.4,.65,.3],terms:[{action:'defend',resource:'all',frac:0},{action:'respect',resource:'all',frac:0}]}]}
        if(t.value==='trade'){cfg.population=54;cfg.funds=6;cfg.mapSize=2.8;cfg.scarcityF=.32;cfg.scarcityW=.38;cfg.gossip=1.35;cfg.learning=1.3;cfg.trail=105;cfg.terms=[{when:'always',action:'honor',resource:'all',fund:-1,frac:0},{when:'always',action:'report',resource:'all',fund:-1,frac:0},{when:'always',action:'market',resource:'all',fund:-1,frac:0}];cfg.groups=[{name:'Mercadores do Rio',share:.36,culture:[.55,.45,.6,.55,.55,.8],terms:[{action:'honor',resource:'all',frac:0}]},{name:'Artesãos da Mata',share:.34,culture:[.4,.65,.5,.7,.5,.6],terms:[{action:'secret',resource:'all',frac:0}]},{name:'Agricultores',share:.3,culture:[.7,.4,.65,.35,.7,.35],terms:[{action:'give',resource:'food',frac:.1}]}]}
        if(t.value==='war'){cfg.population=60;cfg.funds=4;cfg.mapSize=2.7;cfg.scarcityF=.62;cfg.pressure=1.4;cfg.war=1.7;cfg.protection=.35;cfg.punishment=1.3;cfg.groups=[{name:'Aliança do Norte',share:.42,culture:[.35,.75,.5,.65,.35,.4],terms:[{action:'defend',resource:'all',frac:0},{action:'avenge',resource:'all',frac:0}]},{name:'Aliança do Sul',share:.42,culture:[.42,.72,.45,.6,.4,.38],terms:[{action:'defend',resource:'all',frac:0},{action:'wergeld',resource:'all',frac:0}]}];cfg.terms=[{when:'always',action:'peace',resource:'all',fund:-1,frac:0},{when:'always',action:'wergeld',resource:'all',fund:-1,frac:0}]}
        if(t.value==='island'){cfg.population=34;cfg.funds=3;cfg.mapSize=1.5;cfg.scarcityF=.62;cfg.scarcityW=.68;cfg.scarcityS=.75;cfg.trail=45;cfg.languages=1;cfg.langDrift=.65;cfg.climate=1.25;cfg.ecology=1.2;cfg.groups=[{name:'Comunidade da Ilha',share:.72,culture:[.75,.3,.8,.55,.7,.25],terms:[{action:'aid',resource:'all',frac:.2},{action:'endogamy',resource:'all',frac:0},{action:'build',resource:'all',frac:0}]}]}
        if(t.value==='clans')cfg.groups=[
          {name:'Povo das Conchas',share:.4,culture:[.9,.2,.85,.6,.5,.2],terms:[{action:'ritual',resource:'all',frac:0},{action:'build',resource:'all',frac:0},{action:'deposit',resource:'food',frac:.15}]},
          {name:'Gente do Fogo',share:.4,culture:[.15,.9,.4,.3,.4,.35],terms:[{action:'burn',resource:'all',frac:0},{action:'peace',resource:'all',frac:0}]}];
        if(t.value==='lineage')cfg.groups=[
          {name:'Os Leais',share:.5,culture:[.4,.5,.5,.4,.9,.15],terms:[{action:'exclusive',resource:'all',frac:0},{action:'endogamy',resource:'all',frac:0},{action:'care',resource:'all',frac:.2},{action:'tribute',resource:'all',frac:.1}]},
          {name:'Os Abertos',share:.3,culture:[.5,.4,.6,.7,.2,.9],terms:[{action:'aid',resource:'all',frac:.2}]}];
        // Perfis de conduta (traços iniciais de cada pessoa) + regras de partida: a marca das condições iniciais (regras.js, cfg.imprint).
        // Mistura completa de partida por cenário: perfis de agentes (traços), regras gerais (inclusive com condição e por ofício), grupos com costumes e viés próprio.
        {
          const P=(name,share,coop,fraud,loyal,copy,trade,claim)=>({name,share,coop,fraud,loyal,copy,trade,claim});
          const T=(action,extra={})=>({when:'always',action,resource:'all',fund:-1,frac:0,...extra});
          const G=(name,share,culture,terms,extra={})=>({name,share,culture,terms,...extra});
          const CR=k=>({join:'all',items:[{f:'oficio',arg:k,cmp:'==',v:1}]}),ATK={join:'all',items:[{f:'ataque',cmp:'==',v:1}]},HUNGRY={join:'all',items:[{f:'famintos',cmp:'>=',v:1}]},
            NIGHT={join:'all',items:[{f:'noite',cmp:'==',v:1}]},POOR={join:'all',items:[{f:'comida',cmp:'<',v:3},{f:'filhos',cmp:'>=',v:1}]};
          const g=i=>cfg.groups[i];
          const X={
            free:()=>{cfg.profiles=[P('Solidários',.3,.75,.15,.5,.5,.4,.3),P('Independentes',.4,.4,.5,.4,.3,.5,.6),P('Oportunistas',.2,.15,.8,.2,.3,.6,.8),P('Imitadores',.1,.5,.4,.5,.95,.5,.4)]},
            aid:()=>{cfg.profiles=[P('Cooperativos',.45,.9,.05,.85,.6,.3,.2),P('Cautelosos',.3,.5,.3,.7,.5,.4,.4),P('Mercadores',.15,.4,.3,.6,.8,.95,.7),P('Oportunistas',.1,.15,.8,.2,.3,.6,.8)];
              cfg.terms.push(T('nosteal'),T('noassault'),T('report'),T('care',{frac:.1,cond:POOR}));
              g(0).terms.push(T('honor'),T('ritual'));g(0).fraud=.3;
              cfg.groups.push(G('Viajantes',.2,[.45,.6,.55,.6,.4,.7],[T('market'),T('repay'),T('aid',{frac:.1,cond:HUNGRY})],{claim:.6}))},
            share:()=>{cfg.profiles=[P('Contribuintes',.45,.8,.1,.8,.6,.3,.3),P('Beneficiários',.25,.5,.5,.4,.5,.4,.4),P('Fiscais do fundo',.15,.6,.05,.95,.5,.3,.5),P('Aproveitadores',.15,.1,.85,.15,.3,.5,.7)];
              cfg.terms.push(T('report'),T('fine'),T('nofundraid'),T('quota'),T('aid',{frac:.15,cond:HUNGRY}));
              g(0).terms.push(T('nofundraid'),T('report'));
              cfg.groups.push(G('Guardiães do Fundo',.15,[.6,.4,.85,.4,.7,.3],[T('guard',{frac:.1}),T('fine'),T('defend',{cond:ATK}),T('report')],{claim:.6,fraud:.2}))},
            scarce:()=>{cfg.profiles=[P('Prudentes',.4,.6,.2,.6,.5,.4,.5),P('Acumuladores',.25,.25,.5,.4,.3,.6,.85),P('Solidários',.25,.8,.1,.7,.7,.3,.3),P('Desesperados',.1,.2,.7,.2,.4,.4,.7)];
              cfg.terms.push(T('quota'),T('replant'),T('lowfish'),T('aid',{frac:.12,cond:HUNGRY}),T('nosteal'));
              cfg.groups.push(G('Coletores',.4,[.6,.4,.7,.55,.6,.3],[T('replant'),T('quota'),T('aid',{frac:.1,cond:POOR}),T('lowfish')]),G('Caçadores do Vale',.3,[.35,.65,.45,.6,.4,.6],[T('defend',{cond:ATK}),T('nosteal'),T('feast')],{claim:.6}))},
            property:()=>{cfg.profiles=[P('Proprietários zelosos',.35,.3,.2,.7,.4,.6,.9),P('Lavradores',.4,.6,.1,.6,.6,.4,.3),P('Invasores',.15,.15,.75,.2,.3,.4,.8),P('Arrendatários',.1,.45,.3,.6,.5,.6,.35)];
              cfg.terms.push(T('nosteal'),T('noassault'),T('fine'),T('report'));
              g(0).terms.push(T('nosteal'),T('fine'),T('exclusive'));g(0).claim=.75;
              g(1).terms.push(T('rent',{frac:.15,cond:CR('g')}),T('repay'));
              cfg.groups.push(G('Arrendatários',.15,[.5,.45,.6,.55,.55,.45],[T('rent',{frac:.15}),T('repay'),T('honor')]))},
            market:()=>{cfg.profiles=[P('Mercadores',.3,.4,.3,.6,.8,.95,.7),P('Artesãos',.25,.5,.3,.6,.6,.7,.6),P('Produtores',.25,.65,.2,.6,.5,.4,.3),P('Fraudadores',.1,.1,.85,.1,.4,.7,.6),P('Informantes',.1,.5,.2,.7,.9,.5,.3)];
              cfg.terms.push(T('repay'),T('fine'),T('nosteal'),T('quota'));
              g(0).terms.push(T('repay'),T('fine'));g(0).claim=.7;g(1).terms.push(T('honor'),T('market',{cond:CR('k')}));g(2).terms.push(T('report'),T('aid',{frac:.1,cond:HUNGRY}))},
            chief:()=>{cfg.profiles=[P('Súditos obedientes',.45,.5,.1,.85,.7,.4,.3),P('Nobres',.2,.3,.3,.6,.4,.5,.85),P('Rebeldes',.15,.3,.6,.15,.3,.4,.6),P('Comerciantes',.1,.4,.3,.5,.7,.9,.6)];
              cfg.terms.push(T('fine'),T('nosteal'),T('report'),T('feast'),T('guard',{frac:.1,cond:NIGHT}));
              g(0).terms.push(T('feast'),T('fine'),T('exclusive'));g(0).claim=.8;g(1).terms.push(T('honor'),T('report'));
              cfg.groups.push(G('Rebeldes das Margens',.12,[.4,.7,.35,.35,.3,.6],[T('boycott'),T('noassault'),T('avenge')],{fraud:.6,claim:.6}))},
            clans:()=>{cfg.profiles=[P('Devotos',.35,.6,.05,.9,.8,.3,.3),P('Guerreiros',.3,.2,.5,.5,.4,.3,.8),P('Andarilhos',.2,.5,.4,.3,.5,.8,.3),P('Aproveitadores',.1,.1,.85,.15,.3,.5,.7)];
              cfg.terms.push(T('peace'),T('nosteal'));
              g(0).terms.push(T('feast'),T('nosteal'),T('report'),T('aid',{frac:.1,cond:HUNGRY}));g(0).fraud=.3;
              g(1).terms.push(T('avenge'),T('defend',{cond:ATK}),T('raidOutsiders'));g(1).claim=.75;g(1).fraud=.6;
              cfg.groups.push(G('Andarilhos do Meio',.15,[.5,.5,.5,.5,.5,.6],[T('market'),T('honor')]))},
            lineage:()=>{cfg.profiles=[P('Leais',.45,.5,.1,.95,.7,.2,.5),P('Abertos',.3,.7,.3,.3,.4,.7,.2),P('Desertores',.1,.2,.6,.1,.2,.5,.5),P('Anciões',.1,.6,.05,.9,.6,.2,.4)];
              cfg.terms.push(T('wergeld'),T('avenge'),T('secret'),T('peace'));
              g(0).terms.push(T('wergeld'),T('defend',{cond:ATK}),T('ritual'),T('feast'));g(0).claim=.7;
              g(1).terms.push(T('market',{cond:CR('k')}),T('report'),T('repay'));
              cfg.groups.push(G('Estrangeiros',.15,[.5,.5,.5,.6,.4,.7],[T('honor'),T('market')],{fraud:.4}))},
            drought:()=>{cfg.profiles=[P('Migrantes',.3,.6,.3,.4,.8,.6,.3),P('Agricultores',.35,.6,.1,.7,.5,.4,.6),P('Acumuladores',.15,.2,.5,.4,.3,.6,.9),P('Solidários',.2,.85,.05,.7,.7,.3,.2)];
              cfg.terms.push(T('quota'),T('noassault'),T('report'),T('aid',{frac:.15,cond:HUNGRY}),T('lowfish'));
              g(0).terms.push(T('lowfish'),T('quota'));g(1).terms.push(T('nosteal'),T('defend',{cond:ATK}));
              cfg.groups.push(G('Migrantes da Estrada',.2,[.5,.55,.5,.7,.35,.65],[T('market'),T('repay'),T('aid',{frac:.15,cond:POOR})]))},
            commons:()=>{cfg.profiles=[P('Guardiões',.35,.8,.05,.85,.5,.3,.4),P('Pastores',.3,.5,.3,.5,.5,.5,.6),P('Aproveitadores',.15,.15,.8,.2,.3,.5,.7),P('Imitadores',.2,.5,.3,.5,.95,.5,.4)];
              cfg.terms.push(T('lowfish'),T('replant'),T('fine'),T('nofundraid'),T('report'));
              g(0).terms.push(T('quota'),T('fine'),T('report'));
              cfg.groups.push(G('Pastores das Encostas',.22,[.55,.5,.6,.5,.6,.45],[T('quota'),T('replant'),T('lowfish'),T('guard',{frac:.08,cond:NIGHT})],{claim:.6}))},
            raidprobe:()=>{
              cfg.profiles=[
                {...P('Famílias em escassez',.45,.25,.85,.35,.4,.25,.8),boldness:.94,initialFood:.25},
                {...P('Famílias com reservas',.4,.6,.15,.8,.55,.6,.65),boldness:.38,initialFood:6},
                {...P('Intermediários oportunistas',.15,.35,.65,.45,.6,.85,.5),boldness:.72,initialFood:2}
              ];
              cfg.groups=[
                G('Margem seca',.45,[.25,.75,.3,.25,.8,.4],[T('pactRaid'),T('raidOutsiders'),T('peace')],{claim:.8,fraud:.85}),
                G('Margem fértil',.4,[.75,.25,.75,.7,.25,.6],[T('nosteal'),T('defend',{cond:ATK}),T('report'),T('guard',{frac:.1}),T('wergeld')],{claim:.6,fraud:.15})
              ];
              cfg.terms=[T('noassault'),T('report')];
              cfg.spawns=[{x:.43,y:.46,share:.4,profile:0,group:0},{x:.58,y:.46,share:.35,profile:1,group:1},{x:.52,y:.58,share:.1,profile:2,group:-1}];
            },
            frontier:()=>{cfg.profiles=[P('Colonos',.35,.5,.2,.6,.5,.5,.8),P('Saqueadores',.2,.1,.8,.2,.3,.3,.7),P('Milícia',.2,.5,.1,.85,.5,.3,.6),P('Comerciantes de fronteira',.15,.4,.3,.5,.7,.9,.6)];
              cfg.terms.push(T('fightOutsiders'),T('noassault'),T('nosteal'),T('defend',{cond:ATK}),T('guard',{frac:.12,cond:NIGHT}));
              g(0).terms.push(T('fightOutsiders'),T('avenge'));g(0).claim=.7;g(1).terms.push(T('nooutgroupraid'),T('wergeld'));
              cfg.groups.push(G('Forasteiros',.12,[.5,.5,.5,.6,.4,.7],[T('market'),T('honor'),T('repay')],{fraud:.4}))},
            trade:()=>{cfg.profiles=[P('Mercadores',.3,.4,.3,.6,.8,.95,.7),P('Artesãos',.25,.5,.3,.6,.6,.7,.6),P('Agricultores',.25,.6,.1,.6,.5,.4,.4),P('Trapaceiros',.1,.1,.85,.1,.4,.7,.6),P('Informantes',.1,.5,.2,.7,.9,.5,.3)];
              cfg.terms.push(T('repay'),T('fine'),T('nosteal'),T('quota'));
              g(0).terms.push(T('repay'),T('report'),T('fine'));g(0).claim=.7;g(1).terms.push(T('honor'),T('market',{cond:CR('k')}));g(2).terms.push(T('aid',{frac:.1,cond:HUNGRY}),T('nosteal'))},
            war:()=>{cfg.profiles=[P('Guerreiros',.3,.25,.5,.6,.4,.3,.8),P('Pacificadores',.25,.75,.05,.75,.6,.4,.3),P('Camponeses',.3,.5,.2,.5,.7,.4,.4),P('Oportunistas',.15,.1,.75,.2,.3,.5,.7)];
              cfg.terms.push(T('noassault'),T('executeRulebreaker'),T('fine'),T('report'),T('defend',{cond:ATK}));
              g(0).terms.push(T('raidOutsiders'),T('fightOutsiders'));g(0).claim=.75;g(1).terms.push(T('nooutgroupraid'),T('peace'));
              cfg.groups.push(G('Mediadores',.16,[.6,.4,.7,.5,.6,.4],[T('peace'),T('wergeld'),T('honor'),T('report')],{fraud:.1}))},
            island:()=>{cfg.profiles=[P('Ilhéus unidos',.5,.8,.1,.8,.8,.3,.3),P('Navegadores',.2,.4,.3,.4,.5,.8,.4),P('Isolacionistas',.2,.3,.3,.6,.4,.1,.8),P('Aproveitadores',.1,.15,.8,.2,.3,.5,.7)];
              cfg.terms.push(T('nosteal'),T('noassault'),T('replant'),T('lowfish'),T('ritual'));
              g(0).terms.push(T('lowfish'),T('replant'),T('feast'));
              cfg.groups.push(G('Pescadores do Cais',.28,[.6,.4,.7,.5,.6,.35],[T('lowfish'),T('quota'),T('aid',{frac:.12,cond:POOR}),T('guard',{frac:.08,cond:NIGHT})]))}
          };
          X[t.value]?.();
        }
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
      if(b.dataset.do==='seed'){cfg.seed=newSeed();el.querySelector('#eseed').value=cfg.seed;return}
      const invalid=el.querySelector('input:invalid');if(invalid){invalid.reportValidity();return}
      for(const r of cfg.terms)if(r.fund>=cfg.funds)r.fund=-1;
      if(b.dataset.do==='launch'){
        if(tab===8){configCode=el.querySelector('#econfig-code').value;if(!applyConfigCode()){render();return}}
        if(allocationError()){tab=7;render();el.querySelector('#allocation').scrollIntoView();return}
        migrate();
        launch(cfg);return;
      }
      if(b.dataset.do==='sync-code'){configCode=JSON.stringify(cfg,null,2);configDirty=false;configMessage='JSON atualizado com os valores atuais do formulário.';render();return}
      if(b.dataset.do==='apply-code'){configCode=el.querySelector('#econfig-code').value;if(!applyConfigCode()){render();return}render();return}
      if(b.dataset.tab!==undefined){const nextTab=+b.dataset.tab;if(tab===8)configCode=el.querySelector('#econfig-code').value;if(nextTab===8&&!configDirty){configCode=JSON.stringify(cfg,null,2);configMessage=''}tab=nextTab}
      if(b.dataset.gremove!==undefined){detach('group',+b.dataset.gremove);cfg.groups.splice(+b.dataset.gremove,1)}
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
