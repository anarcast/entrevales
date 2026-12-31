/* gruta.js — Explorar cavernas em níveis e contar o que se viu (CV-5, #555; SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE §5).
   Só no mundo de cavernas escassas (cfg.cavernasEscassas=1), onde há cavernas profundas. Níveis: 0 entrada, 1 galeria, 2 fundo (cave.prof 1, 2, 3).
   SABER: a.grutas (caverna → {nivel: até onde se conhece, fim: se dali não passa, bens: [{k,n,nivel}], urso, quando, de}). nivel -1 = só viu a boca, de passagem.
   Ninguém decide pelo conteúdo real: a escolha lê apenas a.grutas e a.grutaFe (quanto a pessoa aprendeu a esperar de um nível desconhecido).
   VALOR do desconhecido: novidade, igual para toda caverna ainda não vista, maior em quem tem curiosity e strategy.explore altos. Cada nível de cada
   caverna é novidade uma vez só; o que se acha (ou não) corrige a.grutaFe. Descer da entrada pede tocha ou vela, que se gasta.
   CONTAR: nos encontros, como em spots.js: até 2 cavernas por conversa, com chance = fala entendida × confiança. O que se ouviu traz de quem.
   MAPA: quem conhece o fundo de alguma caverna e mora com quem não conhece pode riscar um mapa em argila junto ao abrigo; quem passa por ele aprende.
   CONTRATO com a CV-6 (#556): c.veios = [{k, stock, nivel}]. Aqui só se vê o que houver; tirar é da CV-6. Hoje a lista é vazia.
   cfg.explorarCavernas=0 desliga. Medidas: s.tot.grutaVista_0..2, grutaUrso, grutaContada, grutaMapa, grutaMapaLido. */
var Gruta = (() => {
  'use strict';
  const { min, max, hypot, round } = Math, FPM = 120, VISTA = 140, CASA = 450, ARGILA = .6;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const KINDS = new Set(['explorar', 'mapagruta']), NOME = ['a entrada', 'a galeria', 'o fundo'];
  const on = s => s.cfg.cavernasEscassas === 1 && s.cfg.explorarCavernas !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const sabe = (a, c) => a.grutas?.get(c.uid);
  const base = c => ({ nivel: -1, fim: false, bens: [], urso: null, quando: 0, de: null, x: c.x, y: c.y });
  function nota(a, c) { const m = a.grutas ??= new Map(); let k = m.get(c.uid); if (!k) m.set(c.uid, k = base(c)); return k }
  const luz = (s, a) => s.econ.toolTier(a, 'torch') > 0 ? 'torch' : s.econ.toolTier(a, 'candle') > 0 ? 'candle' : null;
  const impulso = a => (a.curiosity ?? .9) * (.3 + 1.4 * (a.strategy?.explore ?? .5));
  const tempo = n => .35 + .3 * n;
  // Vale descer mais um nível? Só entra aqui o que a pessoa sabe.
  function valor(s, a, c, k, ctx) {
    const n = k.nivel + 1, acc = ctx.access(c);
    const urso = k.urso != null && s.frame - k.urso < 240 * FPM / 2 ? 2.5 * (1 - .5 * (a.traits?.boldness ?? .5)) : 0; // meio ano-fauna de cautela
    // Saber de uma caverna serve por muito tempo: mesma régua das obras (Valor.projeto), com o rendimento por minuto de uma panela.
    const novo = Valor.on(s) ? Valor.projeto(s, a, { fluxoPorMin: .45 * impulso(a) * (a.grutaFe ?? 1), chanceTerminar: acc.chance }) : acc.chance * 2 * impulso(a) * (a.grutaFe ?? 1);
    return novo - ctx.work(tempo(n)) - ctx.travel(c) - acc.cost - urso - (typeof Riscos !== 'undefined' ? Riscos.medo(s, a, c) : 0) - (n ? .15 * n * (ctx.V.tc || .3) : 0);
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.pregnant || !a.grutas?.size) return;
    if (s.frame < (a.grutaAt || 0)) return; a.grutaAt = s.frame + FPM / 2;
    const l = luz(s, a); let melhor = null, mv = 0, quer = 0;
    for (const [uid, k] of a.grutas) {
      if (k.fim || k.nivel >= 2 || hypot(k.x - a.x, k.y - a.y) > 700) continue;
      const c = s.objects.get(uid); if (!c || c.dead || c.closed) continue;
      const v = valor(s, a, c, k, ctx);
      if (k.nivel >= 0 && !l) { quer = max(quer, v); continue } // sem luz não se desce: a vontade vira procura por tocha
      if (v > mv) { mv = v; melhor = { kind: 'explorar', site: c, nivel: k.nivel + 1, t: tempo(k.nivel + 1) } }
    }
    a.grutaLuz = quer;
    if (melhor) ctx.consider(melhor, mv);
    mapa(s, a, ctx);
  }
  function values(s, a, V) { if (on(s) && a.grutaLuz > 0) V.tc = max(V.tc || 0, a.grutaLuz) }
  function finish(s, a, t) {
    if (t.kind === 'mapagruta') return risca(s, a, t);
    const c = t.site, n = t.nivel; if (!c || c.dead || c.closed || dist(a, c) > 60) return 0;
    const k = nota(a, c), l = n ? luz(s, a) : null; if (n && !l || n > k.nivel + 1) return 0;
    k.quando = s.frame; k.de = null;
    if (c.status === 'hibernating') { k.urso = s.frame; a.threat = (a.threat || 0) + .5; tally(s, 'grutaUrso'); a.detail = 'Achou um urso dormindo na caverna e saiu.'; return .2 }
    k.urso = null;
    if (l) s.econ.wearTool(s, a, l, .25 * n);
    k.nivel = max(k.nivel, n); k.fim = (c.prof || 1) - 1 <= n;
    k.bens = k.bens.filter(b => b.nivel !== n);
    let achou = 0; const V = a.lastV || {};
    for (const v of c.veios || []) if (v.nivel === n && v.stock > .05) { k.bens.push({ k: v.k, n: v.stock, nivel: n }); achou += (V[v.k] || .3) * min(3, v.stock) }
    // O que se esperava de um nível desconhecido se corrige com o que havia.
    a.grutaFe = clamp((a.grutaFe ?? 1) + .25 * (min(2, achou / 2) - (a.grutaFe ?? 1)), .1, 2);
    if (typeof Riscos !== 'undefined') Riscos.desceu(s, a, c, n, t.t, false);
    tally(s, 'grutaVista_' + n); a.exp && (a.exp.k = (a.exp.k || 0) + .1);
    s.emit('explore', a.id, a.name + ' explorou ' + NOME[n] + ' de uma caverna' + (k.bens.some(b => b.nivel === n) ? ' e achou algo' : '') + '.', 1, c.x, c.y);
    a.detail = 'Explorou ' + NOME[n] + ' da caverna' + (k.fim ? '; dali não passa.' : '; ainda desce mais.');
    return .5 + .3 * n;
  }
  const label = (s, a, t) => t.kind === 'mapagruta' ? ['Riscando um mapa das cavernas', 'build'] : ['Explorando ' + NOME[t.nivel] + ' de uma caverna', 'explore'];
  // ---------- contar ----------
  const vale = k => k.nivel >= 0 || k.urso != null;
  const melhorQue = (x, y) => !y || x.nivel > y.nivel || x.nivel === y.nivel && x.quando > y.quando + 60 * FPM || (x.urso ?? -1) > (y.urso ?? -1);
  const copia = (k, de) => ({ ...k, bens: k.bens.map(b => ({ ...b })), de });
  function aprende(y, uid, k, de) { const t = y.grutas?.get(uid); if (!vale(k) || !melhorQue(k, t)) return false; (y.grutas ??= new Map()).set(uid, copia(k.nivel < (t?.nivel ?? -1) ? { ...t, urso: k.urso } : k, de)); return true }
  function tell(s, a, b) {
    if (!on(s)) return;
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!x.grutas?.size || !y.adult) continue;
      const eff = clamp(Lang.intel(x, y)) * clamp(Social.rel(y, x.id)); if (eff <= 0) continue;
      let n = 0;
      for (const [uid, k] of x.grutas) { if (n >= 2) break; if (!vale(k) || !melhorQue(k, y.grutas?.get(uid))) continue; n++; if (s.rng() < eff && aprende(y, uid, k, x.id)) tally(s, 'grutaContada') }
    }
  }
  // ---------- mapa riscado em argila ----------
  const mapas = s => s.grutaMapas ??= [];
  const perto = (a, m) => hypot(a.cave.x - m.x, a.cave.y - m.y) < 300;
  function mapa(s, a, ctx) {
    if (CavernaUso.available(a, 'a') < ARGILA) return;
    const uteis = [...a.grutas.values()].filter(k => k.nivel >= 1 || k.bens.length); if (!uteis.length) return;
    if (mapas(s).some(m => !m.dead && perto(a, m) && m.n >= uteis.length)) return;
    const gente = s.agents.filter(b => b !== a && b.adult && !b.dead && (a.group >= 0 && b.group === a.group || (a.ties.get(b.id) || 0) > .3) && dist(b.cave, a.cave) < 300 && ![...(b.grutas?.values() || [])].some(k => k.nivel >= 1)).length;
    if (!gente) return;
    const site = { x: a.cave.x + 22, y: a.cave.y + 26, kind: 'spot', uid: 'spotG' };
    ctx.consider({ kind: 'mapagruta', site, t: .35 }, .3 * min(6, gente) * (a.solidarity ?? .5) * min(2, uteis.length) - ctx.work(.35) - .4 * ctx.travel(site) - ARGILA * (ctx.V.a || .2));
  }
  function risca(s, a, t) {
    const l = [...(a.grutas || [])].filter(([, k]) => vale(k)); if (!l.length || CavernaUso.available(a, 'a') < ARGILA) return 0;
    s.acc.input.a += s.econ.use(a, 'a', ARGILA);
    for (const m of mapas(s)) if (perto(a, m)) m.dead = true; // o mapa novo toma o lugar do velho
    s.grutaMapas = mapas(s).filter(m => !m.dead); s.grutaMapas.push({ x: round(t.site.x), y: round(t.site.y), autor: a.id, feito: s.frame, n: l.filter(([, k]) => k.nivel >= 1 || k.bens.length).length, notas: l.map(([u, k]) => [u, copia(k, a.id)]) });
    tally(s, 'grutaMapa'); s.emit('build', a.id, a.name + ' riscou em argila um mapa das cavernas que conhece.', 1, t.site.x, t.site.y); a.detail = 'Riscou um mapa das cavernas.'; return .4;
  }
  function init(s) { if (on(s)) minute(s) }
  function minute(s) {
    if (!on(s)) return;
    for (const a of s.agents) {
      if (a.dead || !a.adult) continue;
      const casa = a.grutaCasa !== a.cave.uid; if (casa) a.grutaCasa = a.cave.uid;
      for (const c of s.world.caves) if (!c.dead && !sabe(a, c) && (dist(a, c) < VISTA || casa && dist(a.cave, c) < CASA)) nota(a, c);
      const d = a.dentro; if (d) { const k = nota(a, d.caverna); if (k.nivel < 0) { k.nivel = 0; k.quando = s.frame; k.fim = (d.caverna.prof || 1) <= 1 } } // quem dorme nela conhece a entrada
      for (const m of s.grutaMapas || []) if (dist(a, m) < 60) for (const [u, k] of m.notas) if (aprende(a, u, k, m.autor)) tally(s, 'grutaMapaLido');
    }
  }
  // Nível em que a pessoa está enquanto explora (dentro.js).
  const nivel = a => (a.task?.kind === 'explorar' || a.task?.kind === 'mineCave') && a.task.phase === 'work' ? a.task.nivel : 0;
  function summary(s) { const t = s.tot || {}, ad = s.agents.filter(a => a.adult && !a.dead); return { entradas: t.grutaVista_0 || 0, galerias: t.grutaVista_1 || 0, fundos: t.grutaVista_2 || 0, ursos: t.grutaUrso || 0, contadas: t.grutaContada || 0, mapas: t.grutaMapa || 0, conhecidasPorAdulto: +(ad.reduce((v, a) => v + [...(a.grutas?.values() || [])].filter(k => k.nivel >= 0).length, 0) / max(1, ad.length)).toFixed(2) } }
  return { KINDS, on, init, minute, options, values, finish, label, tell, nivel, sabe, impulso, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Gruta', ordem: 260, mod: Gruta });
