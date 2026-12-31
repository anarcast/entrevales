/* CO-1: fotografia dos lugares físicos. Nenhuma ficha altera a partida. */
var Lugares = (() => {
  const on = s => s.cfg?.lugares !== 0;
  const kinds = new Set(['cave','fund','work','smithy','tablets','temple','well','ditch','hearth','device']);
  const identity = o => o.kind+':'+(o.uid ?? o.id ?? (o.x+','+o.y));
  function objects(s) {
    const w = s.world || {};
    return [...new Set([w.caves,w.camps,w.funds,s.works,s.temples,s.arch?.houses,
      s.fer?.list,s.wat?.wells,s.wat?.ditches,s.hearths,s.tech?.devices].flatMap(list=>list||[]))]
      .filter(o=>o&&!o.dead&&kinds.has(o.kind));
  }
  const person = a => typeof a==='object' ? a?.id : a;
  function ownership(s,o) {
    const claim = o.kind==='cave'&&typeof Social!=='undefined' ? Social.owner(s,o) : null;
    const id = o.kind==='cave' ? person(claim) : person(o.owner);
    if(id!=null)return {tipo:'pessoa',id};
    if(o.group!=null&&o.group>=0)return {tipo:'grupo',id:o.group};
    return null;
  }
  const copyBag = b => b&&typeof b==='object'&&!Array.isArray(b) ? {...b} : null;
  const parts = (...names) => names.map(n=>[n,1]);
  function rooms(s,o,active) {
    const list=[];
    function add(key,nome,andar,funcoes,bag=null,nivel=0,capacity=null) {
      list.push({id:identity(o)+'/'+key,em:o.uid??o.id,andar,nivel,nome,ativo:active,
        fim:null,ap:active&&funcoes.length?[{partes:funcoes.map(p=>[...p]),q:o.integrity??1,gasto:0}]:[],
        funcoes:active?funcoes.map(p=>[...p]):[],estante:active?copyBag(bag):null,
        capacidade:capacity,alvo:null,ficha:null,turno:[],marcas:{},usuarios:[]});
    }
    switch(o.kind){
      case 'cave':
        add('entrada',o.camp?'Acampamento':'Entrada',0,parts('abrigar','guardar'),o.stock,0,typeof Economy!=='undefined'?CavernaUso.capacity(s,o,Economy.CAVE_CAP[o.level||0]+(o.store?.cap||0)+(o.silo?Economy.SILO_CAP:0)):null);
        for(let n=1;n<(o.prof||1);n++)add('nivel'+n,n===1?'Galeria':'Fundo',-n,parts('explorar',...((o.veios||[]).some(v=>v.nivel===n&&v.stock>0)?['extrair']:[])),null,n);
        break;
      case 'fund':
        add('deposito','Depósito',0,parts('guardar'),o.stock,0,typeof Economy!=='undefined'?Economy.FUND_CAP[o.level||0]+(o.silo?Economy.SILO_CAP:0):null);
        if(o.shelter>0)add('abrigo','Abrigo',0,parts('abrigar'));
        break;
      case 'work': {
        const d=typeof Works!=='undefined'?Works.DESIGNS?.[o.type]:null;
        const S=typeof Predio!=='undefined'?Predio.salas(s,o):null;
        // Vários cômodos (predio.js): o primeiro fica com a chave de sempre; as partes da construção valem para todos.
        if(S)S.forEach((r,i)=>add(i?'c'+(i+1):'principal','Cômodo '+(i+1),r.andar,d.parts,i?null:o.consStock));
        else add('principal',d?.name||o.type||'Obra',0,d?.parts||[],o.consStock);
        break;
      }
      case 'smithy':add('principal','Oficina',0,parts('segurar fogo','forjar','fundir'));break;
      case 'tablets':add('principal','Arquivo',0,parts('conter','abrigar','registrar'));break;
      case 'temple':add('principal','Templo',0,parts('reunir','celebrar'));break;
      case 'well':add('principal','Poço',0,parts('conduzir água'));break;
      case 'ditch':add('principal','Canal',0,parts('conduzir água'));break;
      case 'hearth':add('principal','Fogueira',0,parts('segurar fogo'));break;
      case 'device': {
        const functions={forja:['segurar fogo'],altoforno:['segurar fogo'],forno:['segurar fogo'],
          celeiro:['guardar'],canal:['conduzir água'],varal:['secar'],moquem:['defumar']};
        add('principal',o.type||'Aparelho',0,parts(...(functions[o.type]||[])));
        break;
      }
    }
    return list;
  }
  function fillUsers(s,o,list) {
    const agents=s.agents||[];
    const byId=new Map(agents.filter(a=>!a.dead).map(a=>[a.id,a]));
    const entries=list.map(()=>new Map());
    function put(id,role,index=0) {
      if(!byId.has(id))return;
      const map=entries[index]||entries[0];
      if(!map)return;
      if(!map.has(id))map.set(id,{id,nome:byId.get(id).name,funcoes:[]});
      const user=map.get(id);
      if(!user.funcoes.includes(role))user.funcoes.push(role);
    }
    put(person(o.keeper),'encarregado');put(person(o.officiant),'oficiante');
    for(const id of o.guards||[])put(person(id),'guarda');
    if(o.users instanceof Map)for(const [id,when] of o.users)
      if(Number.isFinite(when)&&s.frame-when<=4800)put(person(id),'uso recente');
    for(const a of agents){
      if(a.dead)continue;
      if(a.cave===o)put(a.id,'morador');
      if(a.dentro?.caverna===o)put(a.id,'presente',a.dentro.nivel||0);
      else if(a.boca===o)put(a.id,'na entrada');
      const t=a.task;
      if(t&&(t.site===o||t.work===o||t.kind==='store'&&a.cave===o||t.kind==='deliver'&&(t.to===o||t.to?.cave===o)))
        put(a.id,t.kind);
    }
    list.forEach((r,i)=>{r.usuarios=[...entries[i].values()]});
  }
  function comodos(s,o) {
    const active=o.kind==='work'?!!o.done:['fund','ditch','smithy'].includes(o.kind)?!!o.built:true;
    return rooms(s,o,active);
  }
  function ficha(s,o) {
    if(!on(s)||!o||o.dead||!kinds.has(o.kind))return null;
    const active=o.kind==='work'?!!o.done:['fund','ditch','smithy'].includes(o.kind)?!!o.built:true;
    const cs=comodos(s,o);
    if(typeof Estantes!=='undefined'&&Estantes.on(s))for(const r of cs){
      const e=Estantes.get(s,r.id);if(!e)continue;
      r.estoqueLegado=r.estante;r.estante={...e.stock};r.alvo=Object.fromEntries(Object.entries(e.alvo).map(([k,v])=>[k,{...v}]));
      r.ficha={dono:e.dono,grupo:e.grupo,publico:e.publico};
    }
    fillUsers(s,o,cs);
    return {id:identity(o),em:o.uid??o.id,tipo:o.kind,x:o.x??o.a?.x,y:o.y??o.a?.y,
      ativo:active,dono:ownership(s,o),encarregado:person(o.keeper??o.officiant)??null,comodos:cs};
  }
  const list=s=>on(s)?objects(s).map(o=>ficha(s,o)):[];
  function resolve(s,id) {
    if(!on(s)||typeof id!=='string')return null;
    const o=objects(s).find(o=>id.startsWith(identity(o)+'/'));
    if(!o)return null;
    const room=ficha(s,o).comodos.find(r=>r.id===id);
    return room?{object:o,room}:null;
  }
  function painel(s,o,esc) {
    const f=ficha(s,o);
    if(!f)return '';
    const d=f.dono;
    const owner=d?.tipo==='pessoa'?(s.all?.[d.id]?.name||'Pessoa '+d.id):d?'Grupo '+d.id:'Sem dono identificado';
    let html='<section><h4>Ficha do lugar</h4><p class="subtle">Dono: '+esc(owner)+'</p>'+(typeof LugarFim!=='undefined'&&LugarFim.on(s)?'<p class="subtle"><b>Para que serve:</b> '+esc(LugarFim.texto(s,o))+'</p>':'');
    for(const r of f.comodos){
      const functions=r.funcoes.map(p=>p[0]+(p[1]===1?'':' × '+p[1])).join(', ');
      const stock=Object.entries(r.estante||{}).filter(([,n])=>n>0.01).map(([k,n])=>(s.econ?.GOODS[k]?.name||k)+' '+n.toFixed(2)).join(', ');
      const users=r.usuarios.slice(0,8).map(u=>u.nome+' ('+u.funcoes.join(', ')+')').join('; ');
      html+='<p class="subtle"><b>'+esc(r.nome)+'</b> · '+esc(r.ativo?(functions||'Sem função instalada'):'Em construção')+
        (stock?'<br>Estante: '+esc(stock):'')+'<br>Uso: '+esc(users||'Ninguém identificado')+(r.usuarios.length>8?' +'+(r.usuarios.length-8):'')+'</p>';
    }
    return html+'</section>';
  }
  // CO-3 (#768, parte tratar): o lugar encurta o passo pelas partes do SPEC 28.1, nunca por um bônus de nome. Para tratar um doente:
  //   BUSCAR (.35 do tempo): cai a 40% se há erva numa estante no lugar (a menos de 90 px do doente);
  //   FAZER (.45): cada função que ajuda no lugar (conduzir água, deitar, segurar fogo, conter, medir, clarear, separar; no máximo 3) tira 15% dessa parte;
  //   PREPARAR e REFAZER (.2) não mudam. Sem função nem estante por perto o fator é 1 (tempo de hoje); o piso é .59 (um passo nunca some, 28.4).
  // Lê só os cômodos já fichados (nada de nome de prédio). cfg.lugarPasso=0 desliga. Forjar e anotar ainda não entram.
  const AJUDA = { tratar: ['conduzir água', 'deitar', 'segurar fogo', 'conter', 'medir', 'clarear', 'separar'],
    // Fabricar e cozinhar só contam com o que se monta para isso (aparelhos.js, CO-5).
    fabricar: ['arrumar', 'medir', 'apoiar', 'prender', 'clarear'], cozinhar: ['apoiar', 'esmagar', 'conduzir água', 'segurar fogo', 'conter', 'ventilar'] };
  const ERVAS = ['z', 'i', 'l', 'q', 'u', 'v', 't', 'n', 'f', 'j', 'fl'];
  const memo = new WeakMap();
  function pontos(s) {
    const c = memo.get(s); if (c && s.frame - c.f < 240) return c.l;
    const l = [];
    for (const o of objects(s)) {
      const x = o.x ?? o.a?.x, y = o.y ?? o.a?.y; if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const rs = comodos(s, o).filter(r => r.ativo); if (!rs.length) continue;
      const fn = new Set(), bag = {};
      for (const r of rs) { for (const p of r.funcoes) fn.add(p[0]); if (r.estante) for (const k in r.estante) bag[k] = (bag[k] || 0) + (r.estante[k] || 0) }
      l.push({ x, y, o, fn, bag });
    }
    memo.set(s, { f: s.frame, l }); return l;
  }
  // O mesmo fator, aberto em partes, para a tela dizer de onde vem o ganho (mostra-lugar.js).
  function conta(s, pt, ato = 'tratar') {
    if (!on(s) || s.cfg.lugarPasso === 0 || !pt) return null;
    const fn = new Set(), peso = {}, ap = typeof Aparelhos !== 'undefined' && Aparelhos.on(s) && s.aparelhos?.length; let estante = false;
    if (ato !== 'tratar' && !ap) return null;
    for (const p of pontos(s)) {
      if (Math.hypot(p.x - pt.x, p.y - pt.y) > 90) continue;
      if (ato === 'tratar') for (const f of p.fn) if (AJUDA.tratar.includes(f)) { fn.add(f); peso[f] = 1 }
      if (ap) { const A = Aparelhos.funcoes(s, typeof Predio !== 'undefined' ? Predio.sala(s, p.o, ato) : p.o); for (const f in A) if (AJUDA[ato].includes(f)) { fn.add(f); peso[f] = Math.max(peso[f] || 0, A[f]) } }
      if (ato === 'tratar' && ERVAS.some(k => (p.bag[k] || 0) >= .3)) estante = true;
    }
    const deEstante = estante ? .35 * .6 : 0, deFuncoes = .45 * .15 * (ap ? Math.min(3, Object.values(peso).reduce((v, x) => v + x, 0)) : Math.min(3, fn.size));
    return { fator: 1 - deEstante - deFuncoes, estante, deEstante, deFuncoes, funcoes: [...fn] };
  }
  function passo(s, a, ato, pt) {
    return AJUDA[ato] ? conta(s, pt, ato)?.fator ?? 1 : 1;
  }
  return {on,objects,ficha,list,resolve,painel,comodos,dono:ownership,passo,conta,AJUDA};
})();
