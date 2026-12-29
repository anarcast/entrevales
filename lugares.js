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
        add('principal',d?.name||o.type||'Obra',0,d?.parts||[],o.consStock);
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
    let html='<section><h4>Ficha do lugar</h4><p class="subtle">Dono: '+esc(owner)+'</p>';
    for(const r of f.comodos){
      const functions=r.funcoes.map(p=>p[0]+(p[1]===1?'':' × '+p[1])).join(', ');
      const stock=Object.entries(r.estante||{}).filter(([,n])=>n>0.01).map(([k,n])=>(s.econ?.GOODS[k]?.name||k)+' '+n.toFixed(2)).join(', ');
      const users=r.usuarios.slice(0,8).map(u=>u.nome+' ('+u.funcoes.join(', ')+')').join('; ');
      html+='<p class="subtle"><b>'+esc(r.nome)+'</b> · '+esc(r.ativo?(functions||'Sem função instalada'):'Em construção')+
        (stock?'<br>Estante: '+esc(stock):'')+'<br>Uso: '+esc(users||'Ninguém identificado')+(r.usuarios.length>8?' +'+(r.usuarios.length-8):'')+'</p>';
    }
    return html+'</section>';
  }
  return {on,objects,ficha,list,resolve,painel,comodos,dono:ownership};
})();
