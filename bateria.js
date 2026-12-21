/* Bateria: roda muitas partidas em paralelo, sem desenhar, em Web Workers.
   Cada worker recebe só os módulos do motor (recortados do próprio HTML) e roda as partidas que lhe cabem num laço
   apertado, sem setTimeout; assim o painel oculto não deixa a bateria lenta e vários núcleos trabalham ao mesmo tempo.

   Uso no console (ou por javascript_tool):
     Bateria.rodar({
       sementes: ['rio','a1','campo','terra'],          // mundos
       variantes: {com:{}, sem:{court:0}},             // nome -> cfg a sobrepor (padrão: {base:{}})
       minutos: 240,                                   // duração de cada partida
       aCada: 20,                                      // amostra a cada N minutos (0 = só no fim)
       medir: 's=>({pop:s.agents.length})',            // texto de função (s) => objeto; padrão: Bateria.PADRAO
       preparar: 's=>{ s.labAction=(a,t,n)=>{...} }',  // opcional: roda uma vez logo após criar a partida
       workers: 7                                      // padrão: núcleos − 1
     }).then(r => ...)
   Comparar com código antigo sem editar arquivo: numa variante, __trocas: [[trechoAtual, trechoAntigo], ...] troca o texto
   do motor só nos workers dessa variante (cada trecho tem de aparecer uma única vez). Ex.:
     variantes: {atual:{}, antes:{__trocas:[['(f.eAvg-38)/45,.1,1.1)**1.1','(f.eAvg-50)/40,.05,1.1)**1.5']]}}
   Enquanto roda: Bateria.estado (feitas, total, segundos, faltam = estimativa em segundos). No fim: Bateria.ultimo (lista de partidas com amostras)
   e Bateria.tabela() (uma linha por partida, só a última amostra); Bateria.tabela(r,'pop') soma a chave por variante.
   Bateria.salvo() devolve a última bateria mesmo depois de recarregar a página.
   O motor dentro do worker é idêntico ao da página: mesma semente e mesma cfg dão o mesmo resultado.

   ACELERAÇÃO (protocolo completo em PROTOCOLO_TESTES.md). Opções extras de rodar():
     dotar:   {chave:qtd}  cada adulto recebe esses bens em t0 (pula a espera por acumular barro, pedra, comida...)
     choques: [{em:1,fn:'seca'}]  choque datado (minuto simulado); fn é um nome de Bateria.CHOQUES (seca, fome, geada, peste)
              ou o texto de uma função (s,ctx)=>...
     parar:   's=>bool'     armadilha de SUCESSO: checada 1×/min; true encerra a partida (motivo 'sucesso')
     estagna: {medir:'s=>número', janela:15, piso:0, depois:15}  armadilha de ESTAGNAÇÃO: a medida ≤ piso e imóvel por
              'janela' min encerra (motivo 'estagnação')
     popMin:  .2            colapso: a população cai abaixo dessa fração da inicial (motivo 'colapso'); sem gente = 'extinção'
     zStop:   {minZ:2,minimo:3,chaves:[...]}  dispensa as partidas restantes de uma variante cujo efeito sobre a 'base' tem
              |Z|<minZ em todas as chaves, depois de 'minimo' partidas de cada lado (motivo 'z-stop', amostras vazias)
   Cada resultado traz motivo, tFinal, errMax e alertaContabil (|erro contábil| > 1e-8: o teste é inválido, ver o erro). */
const Bateria = (() => {
  'use strict';
  // Módulos que não fazem parte do motor (interface, desenho, editores, ferramentas de página).
  const FORA = new Set(['editor.js', 'guide.js', 'bancada.js', 'laboratorio.js', 'app.js', 'bateria.js', 'analysis.js']);
  const PADRAO = `s=>{const al=s.agents.filter(a=>!a.dead),ad=al.filter(a=>a.adult);
    return {pop:al.length,adultos:ad.length,energia:+(al.reduce((v,a)=>v+a.energy,0)/Math.max(1,al.length)).toFixed(1),
      fundos:s.world.funds.filter(f=>f.built).length,erro:+Math.abs(s.stats.error||0).toExponential(1)}}`;
  // Choques nomeados (texto de função (s,ctx)=>...), aplicados num minuto escolhido: em vez de esperar que a seca ou a fome venham ao acaso.
  const CHOQUES = {
    seca: 's=>{for(const r of s.climate.regions){r.event="seca";r.until=s.frame+120*8}}',
    // Nas duas contas (dotar e fome) o bem criado ou destruído entra em acc.produced / acc.lost, para não violar a contabilidade.
    fome: 's=>{const z=(o)=>{for(const k of Economy.FOOD){if(o.stock[k]>0){s.acc.lost[k]+=o.stock[k];o.stock[k]=0}}};for(const a of s.agents){z(a);if(a.cave&&a.cave.owner===a)z(a.cave)}}',
    geada: 's=>{for(const r of s.climate.regions){r.event="geada";r.until=s.frame+120*3}}',
    peste: 's=>{for(const a of s.agents.slice(0,Math.ceil(s.agents.length/4)))a.energy=Math.min(a.energy,25)}'
  };
  let fonte = null;const urls = new Map();
  const estado = { rodando: false, feitas: 0, total: 0, segundos: 0, erros: [] };
  function motor() {
    if (fonte) return fonte;
    const txt = [...document.scripts].map(x => x.textContent).find(t => t.includes('/* ---- economy.js ---- */'));
    if (!txt) throw new Error('Bateria: não achei o código do motor na página.');
    // O build junta os arquivos com ";\n/* ---- nome.js ---- */\n"; recorta-se por esses marcadores.
    const partes = txt.split(/^\/\* ---- ([\w.-]+\.js) ---- \*\/$/m);
    let out = '';
    for (let i = 1; i < partes.length; i += 2) if (!FORA.has(partes[i])) out += '/* ' + partes[i] + ' */\n' + partes[i + 1].replace(/;\s*$/, '') + ';\n';
    fonte = out;
    return fonte;
  }
  // Código do worker: o motor, um stub mínimo de DOM para módulos que criam canvas ao carregar, e o laço de partidas.
  function workerURL(trocas) {
    const chave = JSON.stringify(trocas || []);
    if (urls.has(chave)) return urls.get(chave);
    let src = motor();
    for (const [de, para] of trocas || []) {
      const n = src.split(de).length - 1;
      if (n !== 1) throw new Error('Bateria: o trecho a trocar aparece ' + n + ' vezes (precisa ser 1): ' + de.slice(0, 80));
      src = src.replace(de, () => para);
    }
    const stub = `self.window=self;const __el=()=>new Proxy(function(){},{get:(t,k)=>k==='getContext'?()=>new Proxy({},{get:()=>()=>({data:[]})}):k==='style'?{}:__el(),apply:()=>__el(),set:()=>true});
      self.document={createElement:()=>__el(),getElementById:()=>__el(),querySelector:()=>__el(),querySelectorAll:()=>[],body:__el(),addEventListener(){},fonts:{ready:Promise.resolve()}};
      self.localStorage={getItem:()=>null,setItem(){},removeItem(){}};self.requestAnimationFrame=()=>0;\n`;
    const laco = `
      const CHOQUES=${JSON.stringify(CHOQUES)};
      self.onmessage=e=>{
        const J=e.data;
        try{
          const medir=new Function('return ('+J.medir+')')();
          const preparar=J.preparar?new Function('return ('+J.preparar+')')():null;
          const cfg=Object.assign(Economy.defaults(),J.cfg,{seed:J.semente});
          const W=World.make(cfg);cfg.population=Math.min(cfg.population,W.caves.length);
          const s=Economy.create(cfg,W,World.random(J.semente+'sim'));
          const ctx={};
          // Dotação em t0 (aquecimento sintético): cada adulto recebe estes bens, para pular a espera por acumular (ex.: barro, pedra, comida).
          if(J.dotar)for(const a of s.agents)if(a.adult)for(const k in J.dotar){a.stock[k]=(a.stock[k]||0)+J.dotar[k];s.acc.produced[k]+=J.dotar[k]}
          if(preparar)preparar(s,ctx);
          const parar=J.parar?new Function('return ('+J.parar+')')():null;
          const estM=J.estagna?new Function('return ('+J.estagna.medir+')')():null;
          const choques=(J.choques||[]).map(c=>({em:c.em,fn:new Function('return ('+(CHOQUES[c.fn]||c.fn)+')')(),feito:false}));
          const amostras=[],t0=Date.now(),pop0=s.agents.length;let prox=J.aCada>0?J.aCada:J.minutos,motivo='fim',tCheck=-1,errMax=0;
          const serie=[];
          while(s.tick<J.minutos){
            Economy.advance(s);
            if(s.tick!==tCheck){
              tCheck=s.tick;
              for(const c of choques)if(!c.feito&&s.tick>=c.em){c.feito=true;c.fn(s,ctx)}
              errMax=Math.max(errMax,Math.abs(s.stats?.error||0));
              // Armadilhas de parada (rodam uma vez por minuto simulado, após o primeiro minuto).
              if(s.agents.length===0){motivo='extinção';break}
              if(J.popMin>0&&s.agents.length<J.popMin*pop0){motivo='colapso';break}
              if(parar&&s.tick>=1&&parar(s,ctx)){motivo='sucesso';break}
              if(estM){
                serie.push(+estM(s,ctx)||0);const w=J.estagna.janela||15,piso=J.estagna.piso??0;
                if(serie.length>w&&s.tick>=(J.estagna.depois||w)){const R=serie.slice(-w-1);if(Math.max(...R)<=piso+1e-9&&Math.max(...R)-Math.min(...R)<1e-9){motivo='estagnação';break}}
              }
            }
            if(s.tick>=prox){amostras.push(Object.assign({t:s.tick},medir(s,ctx)));prox+=J.aCada>0?J.aCada:J.minutos}
          }
          if(!amostras.length||amostras[amostras.length-1].t!==s.tick)amostras.push(Object.assign({t:s.tick},medir(s,ctx)));
          self.postMessage({id:J.id,ok:true,amostras,segundos:(Date.now()-t0)/1000,motivo,tFinal:s.tick,errMax,alertaContabil:errMax>1e-8});
        }catch(err){self.postMessage({id:J.id,ok:false,erro:String(err&&err.stack||err).slice(0,800)})}
      };`;
    const url = URL.createObjectURL(new Blob([stub + src + laco], { type: 'text/javascript' }));
    urls.set(chave, url);
    return url;
  }
  function rodar(op = {}) {
    if (estado.rodando) return Promise.reject(new Error('Bateria: já há uma bateria rodando.'));
    const sementes = op.sementes || ['rio', 'a1', 'campo', 'terra'];
    const variantes = op.variantes || { base: {} };
    const minutos = op.minutos || 60, aCada = op.aCada ?? 0;
    const medir = String(op.medir || PADRAO), preparar = op.preparar ? String(op.preparar) : null;
    // Aceleração (ver COLABORACAO/PROTOCOLO_TESTES.md): dotação em t0, choques datados, armadilhas de parada.
    const extra = { dotar: op.dotar || null, choques: op.choques || null, popMin: op.popMin || 0,
      parar: op.parar ? String(op.parar) : null, estagna: op.estagna ? { ...op.estagna, medir: String(op.estagna.medir) } : null };
    const n = Math.max(1, Math.min(op.workers || Math.max(1, (navigator.hardwareConcurrency || 4) - 1), 16));
    const fila = [];
    for (const semente of sementes) for (const [variante, cfg0] of Object.entries(variantes)) {
      const { __trocas, ...cfg } = cfg0;
      fila.push({ id: fila.length, semente, variante, cfg, minutos, aCada, medir, preparar, url: workerURL(__trocas), ...extra });
    }
    // Z-stop: antes de iniciar uma partida de variante ≠ 'base', compara as já concluídas dessa variante com a base (última amostra de
    // cada partida). Com ≥ minimo partidas de cada lado e |Z| < minZ em todas as chaves observadas, a variante é dispensada.
    const zs = op.zStop ? { minZ: 2, minimo: 3, base: 'base', ...op.zStop } : null;
    const dispensa = variante => { try { return dispensa0(variante) } catch (e) { estado.erros.push("z-stop: " + e); return false } };
    const dispensa0 = variante => {
      if (!zs || variante === zs.base) return false;
      // Só partidas que de fato rodaram (as dispensadas não têm amostras; lê-las travava a fila).
      const fin = v => res.filter(r => r && r.ok && !r.dispensada && r.amostras.length && r.variante === v).map(r => r.amostras[r.amostras.length - 1]);
      const B = fin(zs.base), V = fin(variante);
      if (B.length < zs.minimo || V.length < zs.minimo) return false;
      const ks = (zs.chaves || Object.keys(B[0]).filter(k => k !== 't' && typeof B[0][k] === 'number'));
      for (const k of ks) {
        const b = B.map(x => +x[k] || 0), m = b.reduce((a, c) => a + c, 0) / b.length;
        const sd = Math.max(Math.sqrt(b.reduce((a, c) => a + (c - m) ** 2, 0) / Math.max(1, b.length - 1)), Math.abs(m) * .05, .05);
        const vm = V.reduce((a, x) => a + (+x[k] || 0), 0) / V.length;
        if (Math.abs((vm - m) / sd) >= zs.minZ) return false;
      }
      return true;
    };
    const res = new Array(fila.length);
    // Zera também os contadores opcionais, para não herdar números da bateria anterior.
    Object.assign(estado, { rodando: true, feitas: 0, total: fila.length, segundos: 0, erros: [], inicio: Date.now(), faltam: undefined, alertas: 0, dispensadas: 0 });
    return new Promise(fim => {
      let livres = 0, vivos = 0;
      // Cada worker serve a uma versão do motor; se não há mais partidas dessa versão, é trocado por um da próxima.
      const proximo = w => {
        let k = fila.findIndex(j => j.url === w.url);
        if (k < 0 && fila.length) { w.terminate(); w = criar(fila[0].url); k = 0 }
        let J = k < 0 ? null : fila.splice(k, 1)[0];
        // Partidas de variantes já sem efeito (Z-stop) são puladas e registradas como tais.
        while (J && dispensa(J.variante)) {
          res[J.id] = { semente: J.semente, variante: J.variante, ok: true, amostras: [], dispensada: true, motivo: 'z-stop' };
          estado.feitas++; estado.dispensadas = (estado.dispensadas || 0) + 1;
          const k2 = fila.findIndex(j => j.url === w.url);
          J = k2 < 0 ? null : fila.splice(k2, 1)[0];
        }
        if (!J) { w.terminate(); if (++livres === vivos) concluir(); return }
        w.job = J; const { url: _, ...msg } = J; w.postMessage(msg);
      };
      const concluir = () => {
        estado.rodando = false; estado.segundos = (Date.now() - estado.inicio) / 1000;
        Bateria.ultimo = res;
        try { localStorage.setItem('bateria.ultimo', JSON.stringify({ quando: Date.now(), op: { sementes, variantes, minutos, aCada }, res })) } catch (e) { }
        fim(res);
      };
      const criar = u => {
        const w = new Worker(u); w.url = u;
        w.onmessage = e => {
          const J = w.job, d = e.data;
          res[J.id] = { semente: J.semente, variante: J.variante, ok: d.ok, amostras: d.amostras || [], segundos: d.segundos, erro: d.erro, motivo: d.motivo, tFinal: d.tFinal, errMax: d.errMax, alertaContabil: d.alertaContabil };
          if (d.alertaContabil) estado.alertas = (estado.alertas || 0) + 1;
          if (!d.ok) estado.erros.push(J.semente + '/' + J.variante + ': ' + d.erro);
          estado.feitas++; estado.segundos = (Date.now() - estado.inicio) / 1000;
          estado.faltam = Math.round(estado.segundos / estado.feitas * (estado.total - estado.feitas));
          proximo(w);
        };
        w.onerror = e => { e.preventDefault(); const J = w.job; res[J.id] = { semente: J.semente, variante: J.variante, ok: false, erro: e.message }; estado.erros.push(e.message); estado.feitas++; proximo(w) };
        return w;
      };
      const inicio = [];
      for (let i = 0; i < Math.min(n, fila.length); i++) { const u = fila[Math.floor(i * fila.length / Math.min(n, fila.length))].url; inicio.push(criar(u)); vivos++ }
      inicio.forEach(proximo);
    });
  }
  // Uma linha por partida com a última amostra; com chave, compara variantes somando por variante.
  function tabela(r = Bateria.ultimo, chave) {
    if (!r) return [];
    const linhas = r.map(x => Object.assign({ semente: x.semente, variante: x.variante }, x.ok ? x.amostras[x.amostras.length - 1] : { erro: x.erro }));
    if (!chave) return linhas;
    const soma = {};
    for (const l of linhas) soma[l.variante] = (soma[l.variante] || 0) + (+l[chave] || 0);
    return soma;
  }
  // Resultado da última bateria salvo na página (sobrevive a recarregar).
  function salvo() { try { return JSON.parse(localStorage.getItem('bateria.ultimo')) } catch (e) { return null } }
  return { rodar, tabela, salvo, estado, motor, PADRAO, CHOQUES, ultimo: null };
})();
