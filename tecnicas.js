/* tecnicas.js — Técnicas de contar, combinar e organizar como coisa que se sabe (TC-4, #787; SPEC_ONTOLOGIA §48 e §65.1).
   A lista é DADO: cada módulo registra as suas com Tecnicas.def. Uma técnica nunca diz quem merece e, sozinha, não muda número nenhum: o efeito é dos
   passos que alguém executa, com tempo, no módulo dela. Ninguém nasce sabendo. A pessoa guarda a.tec (Map id → ficha):
     grau 1 ouviu falar · 2 entende · 3 faz · 4 melhora; passos (os que conhece; faltando algum, a versão é incompleta); versao (trocas feitas);
     porque (sabe para que serve; sem isso só repete os gestos e não passa de 2); de, porta, usos, uso (quando usou), palpite, antes.
   APERTO: a.tecAperto conta o que aconteceu à pessoa (disputa, viagem à toa, falta, sobra estragada, espera, recado velho, calote, dívidas, socorro, erro) e esquece.
   SEIS PORTAS: aperto sentido (com tempo livre); reflexão a dois, juntando o que sabem; ver ou ouvir de quem passa; costume repetido; ensino; leitura.
   As duas primeiras, a do costume e a troca de passos pedem aperto; as outras pedem alguém que saiba. Ensinar, praticar, gravar e ler gastam tempo.
   ESQUECER: sem uso o grau cai e depois os passos somem. Quando ninguém mais faz e não há manual, a técnica congela: a versão não muda mais, até alguém redescobrir.
   cfg.tecnicas=0 desliga. Medidas: s.tot.tec_*, s.tecnicas. */
var Tecnicas = (() => {
  'use strict';
  const { min, max, hypot, exp } = Math, FPM = 120, ESQUECE = 8, KINDS = new Set(['praticarTec', 'gravarTec', 'lerTec']);
  const DEFS = new Map(), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const PORTAS = ['aperto', 'reflexao', 'viu', 'costume', 'ensino', 'leitura'], GRAU = ['não sabe', 'ouviu falar', 'entende', 'faz', 'melhora'];
  const on = s => s.cfg.tecnicas !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['tec_' + k] = (t['tec_' + k] || 0) + n };
  const def = (id, d) => { DEFS.set(id, { id, nome: id, serve: [], vem: [], passos: [], troca: {}, costume: [], ...d }) };
  const S = s => s.tecnicas ??= { rows: {}, manuais: [], serial: 0 };
  const row = (s, id) => S(s).rows[id] ??= { portas: {}, primeira: null, autor: null, fizeram: false, congelada: false, congelou: 0, versoes: [] };
  const ficha = (a, id) => a.tec?.get(id), grau = (a, id) => ficha(a, id)?.grau || 0;
  const vid = v => Object.keys(v || {}).sort().map(k => k + '=' + v[k]).join(',') || 'original';
  // ---------- aperto ----------
  function aperto(s, a, k, n = 1) { if (on(s) && a && !a.dead && a.adult) { const m = a.tecAperto ??= {}; m[k] = min(12, (m[k] || 0) + n) } }
  const sente = (a, d) => d.serve.reduce((v, k) => v + (a.tecAperto?.[k] || 0), 0);
  // ---------- saber ----------
  function aprende(s, a, id, porta, { grau: g = 1, passos = null, versao = {}, de = null, porque = false } = {}) {
    const d = DEFS.get(id); if (!d || d.ativa?.(s) === false) return null; const m = a.tec ??= new Map(), P = passos || d.passos; let f = m.get(id);
    if (!f) { m.set(id, f = { grau: 0, passos: [], versao: { ...versao }, de, porta, porque: false, usos: 0, uso: s.frame, palpite: .5, antes: null }); const r = row(s, id); r.portas[porta] = (r.portas[porta] || 0) + 1; tally(s, porta) }
    f.passos = d.passos.filter(p => f.passos.includes(p) || P.includes(p)); f.porque ||= porque;
    f.grau = max(f.grau, f.passos.length < d.passos.length ? 1 : g); if (f.grau >= 2) f.uso = s.frame; return f;
  }
  const base = (d, sabe) => d.vem.every(v => sabe(v) >= 2);
  function descobre(s, a, d, porta) {
    aprende(s, a, d.id, porta, { grau: 2, porque: true }); const r = row(s, d.id);
    if (r.congelada) { r.congelada = false; tally(s, 'redescoberta') }
    if (r.primeira == null) { r.primeira = s.frame; r.autor = a.id; s.emit('invent', a.id, a.name + ' teve uma ideia: ' + d.nome + '.', 1, a.x, a.y) }
  }
  // Tempo livre é vivido, não é uma foto. Medido em 30/12: quase ninguém descansa de dia (0,2% do tempo); a folga está em conversar, namorar, comer,
  // acordar e ficar sem tarefa. Vale quem passou por isso no último minuto; quem está exausto não pensa nisso. Pensar toma mais meio minuto.
  const FOLGA = new Set(['rest', 'idle', 'pause', 'play', 'visit', 'roam', 'wander', 'cao', 'sleep', 'court']), livre = (s, a) => a.energy > 45 && (!a.task || FOLGA.has(a.task.kind) && a.task.kind !== 'sleep' || s.frame - (a.tecFolga ?? -1e9) < FPM);
  // ---------- encontro: refletir, contar, ensinar ----------
  function meet(s, a, b) {
    if (!on(s) || !a.adult || !b.adult) return; a.tecFolga = b.tecFolga = s.frame; // conversar é tempo de pensar
    const lang = typeof Lang !== 'undefined' ? Lang.intel(a, b) : 1;
    for (const [t, l] of [[a, b], [b, a]]) for (const [id, f] of t.tec || []) {
      const d = DEFS.get(id); if (!d) continue; const g = ficha(l, id);
      // Ensinar: quem faz e quem quer (sente o aperto), entre próximos ou de quem é generoso. Toma o tempo dos dois.
      if (f.grau >= 3 && f.porque && (!g || g.grau < 2 || !g.porque) && sente(l, d) > .5 && livre(s, t) && livre(s, l) && Social.rel(t, l.id) + (t.solidarity || 0) > .7) {
        const falta = d.passos.filter(p => !g?.passos.includes(p)), sai = falta.filter(() => s.rng() < .75 * lang), k = 30 + 15 * falta.length;
        a.busyUntil = max(a.busyUntil || 0, s.frame + k); b.busyUntil = max(b.busyUntil || 0, s.frame + k); tally(s, 'aulas'); tally(s, 'tempo', 2 * k / FPM); if (typeof Caderno !== 'undefined') for (const x of [t, l]) Caderno.gasto(s, x, id, k / FPM);
        const n = aprende(s, l, id, 'ensino', { grau: 2, passos: sai, versao: f.versao, de: t.id }); if (n.grau >= 2) n.porque = true; f.uso = s.frame; return;
      }
      // Contar de passagem: chega só parte do que o outro sabe, sem o porquê.
      if (!g && f.passos.length && s.rng() < .06 * lang) { const p = f.passos.filter(() => s.rng() < .6); aprende(s, l, id, 'viu', { passos: p, versao: f.versao, de: t.id }); return }
    }
    // Refletir a dois: juntam o que cada um sabe. Pede tempo livre, aperto e conversa que se entenda.
    if (!livre(s, a) || !livre(s, b) || lang < .5) return;
    for (const d of DEFS.values()) { if (d.ativa?.(s) === false) continue;
      if (!d.vem.length || sente(a, d) < 1 || sente(b, d) < 1 || grau(a, d.id) >= 2 || grau(b, d.id) >= 2 || !base(d, v => max(grau(a, v), grau(b, v)))) continue;
      if (s.rng() >= .04 * (a.curiosity || .5) * (b.curiosity || .5)) continue;
      const k = 60; a.busyUntil = max(a.busyUntil || 0, s.frame + k); b.busyUntil = max(b.busyUntil || 0, s.frame + k); tally(s, 'tempo', 2 * k / FPM);
      descobre(s, a, d, 'reflexao'); if (typeof Caderno !== 'undefined') for (const x of [a, b]) Caderno.gasto(s, x, d.id, k / FPM); aprende(s, b, d.id, 'reflexao', { grau: 2, porque: true }); return;
    }
  }
  // ---------- atos ----------
  const manualVale = (s, m) => s.frame < m.ate && !m.casa.dead, le = (s, a) => typeof Lang === 'undefined' || !Lang.level || Lang.level(s, a) >= 3;
  const temManual = (s, id) => S(s).manuais.some(m => m.tec === id && manualVale(s, m));
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || !a.tec?.size && !S(s).manuais.length) return;
    for (const [id, f] of a.tec || []) {
      const d = DEFS.get(id); if (!d || f.grau < 2) continue; const ap = sente(a, d); if (ap < .5) continue;
      // O que lembro de perder × quanto acho que corta, menos o tempo dos passos.
      ctx.consider({ kind: 'praticarTec', site: a.cave, tec: id, t: .2 + .05 * d.passos.length }, .15 * ap * f.palpite - ctx.work(.2 + .05 * d.passos.length) - .5 * ctx.travel(a.cave));
    }
    if (typeof Registro === 'undefined' || s.cfg.registro === 0 || !le(s, a)) return;
    const h = (s.arch?.houses || []).filter(h => !h.dead && dist(h, a) < 500).sort((x, y) => dist(x, a) - dist(y, a))[0]; if (!h) return;
    if (a.writing_system && CavernaUso.available(a, 'a') >= .1) for (const [id, f] of a.tec || []) {
      if (f.grau < 3 || temManual(s, id)) continue; const sabem = s.agents.filter(b => grau(b, id) >= 3).length;
      ctx.consider({ kind: 'gravarTec', site: h, tec: id, t: .5 }, .45 + 1.2 / (1 + sabem) - ctx.work(.5) - .4 * ctx.travel(h) - .1 * (ctx.V.a || .3));
    }
    for (const m of S(s).manuais) { const d = DEFS.get(m.tec); if (m.casa !== h || !d || !manualVale(s, m) || grau(a, m.tec) >= 2 && ficha(a, m.tec).porque) continue; const ap = sente(a, d); if (ap < .5) continue;
      ctx.consider({ kind: 'lerTec', site: h, manual: m.id, t: .4 }, .2 * ap + .3 * (a.curiosity || .5) - ctx.work(.4) - .4 * ctx.travel(h)) }
  }
  function finish(s, a, t) {
    if (!on(s)) return 0;
    if (t.kind === 'lerTec') { const m = S(s).manuais.find(m => m.id === t.manual); if (!m || !manualVale(s, m)) return 0; const f = aprende(s, a, m.tec, 'leitura', { grau: 2, passos: m.passos, versao: m.versao, de: m.autor, porque: true }), r = row(s, m.tec);
      if (r.congelada && f.grau >= 2) { r.congelada = false; tally(s, 'redescoberta') } tally(s, 'tempo', t.t); if (typeof Caderno !== 'undefined') Caderno.gasto(s, a, m.tec, t.t); a.detail = 'Estudou como se faz: ' + DEFS.get(m.tec).nome + '.'; return 1 }
    const f = ficha(a, t.tec), d = DEFS.get(t.tec); if (!f || !d) return 0;
    if (t.kind === 'gravarTec') { if (f.grau < 3 || CavernaUso.available(a, 'a') < .1) return 0; s.acc.input.a += s.econ.use(a, 'a', .1);
      S(s).manuais.push({ id: S(s).serial++, tec: t.tec, versao: { ...f.versao }, passos: [...f.passos], autor: a.id, casa: t.site, nasceu: s.frame, ate: s.frame + 1e4 }); tally(s, 'manuais'); tally(s, 'tempo', t.t); if (typeof Caderno !== 'undefined') Caderno.gasto(s, a, t.tec, t.t); a.detail = 'Gravou em argila: ' + d.nome + '.'; return 1 }
    if (f.grau < 2) return 0;
    usou(s, a, t.tec, t.t); a.detail = 'Praticou: ' + d.nome + '.'; return 1;
  }
  // Uso com tempo gasto: chamado aqui e pelos módulos que executam os passos de uma técnica.
  function usou(s, a, id, tempo) {
    const f = ficha(a, id), d = DEFS.get(id), r = row(s, id); if (!on(s) || !f || !d || !(tempo > 0)) return; const ap = sente(a, d);
    f.usos++; f.uso = s.frame; if (typeof Caderno !== 'undefined') Caderno.gasto(s, a, id, tempo, true); tally(s, 'usos'); tally(s, 'tempo', tempo); f.antes ??= ap;
    // De quatro em quatro usos compara com antes: o palpite sobe se o aperto caiu, desce se não, e uma troca que não ajudou é desfeita.
    if (f.usos % 4 === 0) {
      const corta = f.antes > .1 ? max(-1, min(1, 1 - ap / f.antes)) : 0; f.palpite = max(0, min(1, .7 * f.palpite + .3 * (.5 + .5 * corta) * (corta > 0 ? 1 : .5)));
      if (f.prova) { if (corta <= 0) { f.versao = f.prova; tally(s, 'trocaDesfeita') } else tally(s, 'trocaMantida'); f.prova = null } f.antes = ap;
    }
    if (f.porque && f.grau === 2 && f.usos >= 4) f.grau = 3; if (f.porque && f.grau === 3 && f.usos >= 12) f.grau = 4;
    if (f.grau >= 3) { r.fizeram = true; r.congelada = false }
    if (f.grau === 4 && !f.prova && !r.congelada && ap > 1 && s.rng() < .1) {
      const K = Object.keys(d.troca); if (!K.length) return; const k = K[Math.floor(s.rng() * K.length)], O = d.troca[k].filter(o => o !== (f.versao[k] ?? d.troca[k][0])); if (!O.length) return;
      f.prova = { ...f.versao }; f.versao = { ...f.versao, [k]: O[Math.floor(s.rng() * O.length)] }; f.antes = ap; tally(s, 'trocas');
      const v = vid(f.versao); if (!r.versoes.some(x => x.v === v)) r.versoes.push({ v, autor: a.id, quando: s.frame });
    }
  }
  // ---------- viver ----------
  function turno(s, a, t) {
    if (!on(s) || !a.adult || !t) return; if (FOLGA.has(t.kind)) a.tecFolga = s.frame;
    if (['gather', 'hunt', 'harvest'].includes(t.kind) && !(s.econ.quantity ? s.econ.quantity(a.production) > 1e-6 : s.econ.KEYS.some(k => a.production[k] > 1e-6))) aperto(s, a, 'viagem', .5);
    costume(s, a, t);
  }
  // O que se faz sempre (guardar e entregar vêm de finishAux; o resto, de turno). Também se perde aos poucos.
  function costume(s, a, t) {
    if (on(s) && a.adult && t) for (const d of DEFS.values()) if (d.ativa?.(s) !== false && d.costume.includes(t.kind)) { const h = a.tecCostume ??= {}; h[d.id] = (h[d.id] || 0) + 1 }
  }
  function sentir(s, a) {
    const m = a.tecAperto; if (m) for (const k in m) { m[k] *= .9; if (m[k] < .02) delete m[k] }
    if (a.tecCostume) for (const k in a.tecCostume) a.tecCostume[k] *= .97;
    const E = s.econ, casa = E.foodOf(a.cave.stock); if (a.energy < 45 || casa + E.foodOf(a.stock) < .5) aperto(s, a, 'falta', .3);
    const some = casa * s.cfg.spoilage * Economy.storageKeep(s, a.cave); if (some > .15) aperto(s, a, 'sobra', min(1, some));
    if ((s.works || []).some(w => !w.dead && !w.done && w.builders?.has(a.id) && s.frame - w.born > 3 * FPM)) aperto(s, a, 'espera', .2);
    const rf = a.fund != null ? a.relatos?.get('fundo:' + a.fund) : null; if (rf && s.frame - rf.frame > 6 * FPM) aperto(s, a, 'recado', .2);
    if ((a.defer?.partilha?.size || 0) >= 3) aperto(s, a, 'divida', .2);
    for (const b of s.agents) if (b !== a && b.cave === a.cave && (b.energy < 30 || b.hp < 40)) { aperto(s, a, 'socorro', .3); break }
  }
  function minute(s) {
    if (!on(s)) return; const quem = {};
    for (const a of s.agents) {
      if (a.dead) continue; if (a.adult) sentir(s, a);
      for (const [id, f] of a.tec || []) {
        // Sem uso, primeiro cai o grau; depois somem os passos, um a um.
        if (s.frame - f.uso > ESQUECE * FPM) { f.uso = s.frame; if (f.grau > 1) { f.grau--; tally(s, 'esqueceu') } else { f.passos.pop(); if (!f.passos.length) { a.tec.delete(id); tally(s, 'sumiu'); continue } } }
        const q = quem[id] ??= [0, 0]; q[0]++; if (f.grau >= 3) q[1]++;
      }
      if (!a.adult || !a.tecAperto || !livre(s, a)) continue;
      for (const d of DEFS.values()) { if (d.ativa?.(s) === false) continue;
        if (grau(a, d.id) >= 2 && ficha(a, d.id).porque) continue; const ap = sente(a, d); if (ap < 1 || !base(d, v => grau(a, v))) continue;
        const hab = a.tecCostume?.[d.id] || 0, porta = hab >= 12 ? 'costume' : 'aperto'; // a chance nasce em aperto 1 e cresce com ele
        if (s.rng() < 1 - exp(-(porta === 'costume' ? .02 : .004 * (ap - 1)) * (a.curiosity || .5))) { a.busyUntil = max(a.busyUntil || 0, s.frame + 60); tally(s, 'tempo', .5); if (typeof Caderno !== 'undefined') Caderno.gasto(s, a, d.id, .5); descobre(s, a, d, porta); break }
      }
    }
    for (const id in S(s).rows) { const r = S(s).rows[id], q = quem[id] || [0, 0];
      if (r.fizeram && !r.congelada && !q[1] && !temManual(s, id)) { r.congelada = true; r.congelou++; tally(s, 'congelou'); s.emit('forget', null, 'Ninguém mais sabe fazer: ' + (DEFS.get(id)?.nome || id) + (q[0] ? '. Sobraram os gestos.' : '.'), 1) } }
    S(s).manuais = S(s).manuais.filter(m => manualVale(s, m));
  }
  const label = (s, a, t) => t.kind === 'gravarTec' ? ['Gravando um modo de fazer', 'build'] : t.kind === 'lerTec' ? ['Lendo um modo de fazer', 'build'] : ['Praticando: ' + (DEFS.get(t.tec)?.nome || 'técnica'), 'build'];
  // Um grupo precisa de uma pessoa que faz e da maioria que entende.
  function grupo(L, id) { const n = L.length, faz = L.filter(a => grau(a, id) >= 3), entende = L.filter(a => grau(a, id) >= 2); return { faz, entende: entende.length, n, pode: faz.length > 0 && entende.length * 2 > n } }
  function painel(s) {
    if (!on(s)) return []; return Object.entries(S(s).rows).map(([id, r]) => { const G = [0, 0, 0, 0, 0]; for (const a of s.agents) if (a.tec?.has(id)) G[grau(a, id)]++; return { id, nome: DEFS.get(id)?.nome || id, graus: G, portas: r.portas, congelada: r.congelada, versoes: r.versoes.length, manual: temManual(s, id) } });
  }
  function summary(s) { const o = {}; for (const [k, v] of Object.entries(s.tot || {})) if (k.startsWith('tec_')) o[k.slice(4)] = +v.toFixed(2); o.conhecidas = Object.keys(S(s).rows).length; o.congeladas = Object.values(S(s).rows).filter(r => r.congelada).length; return o }
  // ---------- sementes (§48.2, §58.3) ----------
  def('riscar-turno', { nome: 'riscar os turnos', serve: ['disputa', 'erro', 'calote'], passos: ['marcar', 'guardar', 'mostrar'], troca: { suporte: ['parede', 'osso', 'barro'] } });
  def('pedir-reposicao', { nome: 'pedir reposição antes de acabar', serve: ['viagem', 'falta'], passos: ['olhar', 'avisar'], costume: ['fund'], troca: { quando: ['no fim', 'na metade'] } });
  def('cartao-puxa', { nome: 'pote vazio que manda encher', serve: ['viagem', 'espera'], vem: ['pedir-reposicao'], passos: ['por-potes', 'tirar', 'devolver-vazio', 'encher'], troca: { potes: ['dois', 'três'], sinal: ['risco', 'pano', 'grito'] } });
  def('medida-combinada', { nome: 'todos os potes com a mesma boca', serve: ['disputa', 'erro'], passos: ['escolher', 'copiar', 'conferir'], costume: ['market'] });
  def('horas-mao', { nome: 'contar as horas de cada coisa', serve: ['disputa'], vem: ['riscar-turno'], pede: { contar: 20 }, passos: ['anotar', 'juntar', 'dividir', 'publicar'],
    troca: { base: ['mao', 'mao+insumo'], soma: ['nada', 'desgaste', 'caminho'], tira: ['um', 'turma', 'muitos'], refaz: ['nunca', 'estacao'] } });
  def('chamar-quem-faz', { nome: 'chamar para ver quem faz', serve: ['espera', 'socorro'], passos: ['dizer', 'ouvir', 'escolher', 'avisar'] });
  def('tarefa-a-vista', { nome: 'deixar a tarefa à vista', serve: ['espera', 'recado'], passos: ['por-a-vista', 'olhar'] });
  def('monte-de-folga', { nome: 'um monte de folga no lugar certo', serve: ['falta', 'sobra'], passos: ['escolher-lugar', 'separar', 'repor'], costume: ['store'], troca: { lugar: ['casa', 'meio'] } });
  def('avisar-o-que-foge', { nome: 'avisar só o que foge do costume', serve: ['recado', 'sobra'], vem: ['pedir-reposicao'], passos: ['saber-o-costume', 'comparar', 'avisar'] });
  def('olhar-sem-aviso', { nome: 'olhar sem avisar', serve: ['erro', 'calote'], passos: ['ir', 'contar', 'comparar'] });
  def('dois-cadernos', { nome: 'cada saída tem uma entrada noutro lugar', serve: ['calote', 'erro', 'divida'], vem: ['riscar-turno'], pede: { escrita: 1 }, passos: ['anotar-saida', 'anotar-entrada', 'somar', 'bater'] });
  def('acertar-em-roda', { nome: 'acertar as dívidas em roda', serve: ['divida'], vem: ['riscar-turno'], passos: ['juntar', 'achar-a-roda', 'riscar'] });
  return { KINDS, PORTAS, GRAU, DEFS, on, def, aperto, sente, aprende, descobre, ficha, grau, vid, usou, meet, options, finish, turno, costume, minute, label, grupo, temManual, painel, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Tecnicas', ordem: 100, mod: Tecnicas });
