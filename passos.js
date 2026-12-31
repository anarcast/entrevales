/* passos.js — Objetivo que vira passos (OR-18, #756; SPEC_ONTOLOGIA_REGIMES_REDISTRIBUICAO.md §6.7 e §6.8).
   Entre "faltam ferramentas" e "oficina que funde" não havia nada. Quem planeja (quem planeja o fundo ou, sem ele, quem propôs o objetivo) escolhe uma OBRA que
   serve ao assunto e anda do fim para o começo: para usar preciso de X, para erguer preciso de Y.
   DE ONDE VÊM OS PASSOS: material e trabalho, de Works.DESIGNS; minério, lenha e saber da oficina, de Ferraria e da operação `fundir`; da vala, o que agua.js cobra.
   Aqui só está escrito a que assunto cada obra serve (SERVE).
   SÓ O QUE CONHECE: a pessoa sabe de um passo se o fez, se viu alguém fazer de perto (a.passos), se tem a técnica ou a ideia da obra, ou se lhe contaram.
   O que não sabe fica fora do plano e aparece quando se chega a ele, como atraso ("descobriu").
   ORDEM: antes de erguer, o que ninguém daqui traz ou sabe (se faltar, o resto foi à toa); depois material e obra; por último o que se junta em qualquer lugar.
   SABER: quem planeja conhece alguém do fundo que sabe → feito; conhece alguém de fora → trazer de fora; ninguém → aprender.
   Passo parado por tempo demais deixa o seguinte andar.
   AGIR: não cria ação nem opção. O passo da vez troca os bens que o objetivo pede (cabeca.js, encargo.js) e quais atos ele puxa (Objetivos.puxa, mesmo peso).
   Na oficina de hoje qualquer um pode fundir: falta de saber atrasa o plano, mas não impede quem tente. Sem s.rng. cfg.passos=0 desliga. Medidas: s.tot.pas_*. */
var Passos = (() => {
  'use strict';
  const { min, max, ceil, hypot, round } = Math, FPM = 120, PERTO = 420, VER = 110, PARADO = 4 * FPM;
  const on = s => s.cfg.passos !== 0 && typeof Objetivos !== 'undefined' && Objetivos.on(s), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['pas_' + k] = (t['pas_' + k] || 0) + n };
  const SERVE = { defesa: ['muro', 'torre'], roca: ['vala'], obras: ['ponte', 'moinho', 'cais'], oficios: ['ferrariaColetiva'], escrita: ['arquivoColetivo'], comida: ['siloColetivo'], troca: ['casacomercio'], cuidado: [], confianca: ['praca'], terras: [] };
  const nomeObra = t => t === 'vala' ? 'vala de irrigação' : Works.DESIGNS[t].name, nomeBem = (s, k) => k === 'minerio' ? 'minério' : k === 'fogo' ? 'lenha ou carvão' : s.econ.GOODS[k]?.name || k;
  // ---------- o que o motor cobra ----------
  const vala = (s, f, pronta) => s.wat?.ditches.find(d => !d.dead && !!d.built === pronta && dist(d.b, f) < PERTO), oficina = (s, f) => typeof Ferraria !== 'undefined' ? Ferraria.smithies(s).find(m => m.built && dist(m, f) < PERTO) : null;
  const obra = (s, f, t) => (s.works || []).find(w => w.type === t && !w.done && !w.dead && dist(w, f) < PERTO);
  function pronta(s, f, t) { return t === 'vala' ? !!vala(s, f, true) : t === 'ferrariaColetiva' ? !!oficina(s, f) : t === 'muro' ? (f.wall || 0) >= 1 : t === 'arquivoColetivo' ? !!s.arch?.houses.some(h => !h.dead && dist(h, f) < PERTO) : t === 'siloColetivo' ? s.world.caves.concat(s.world.camps || []).some(h => h.silo && dist(h, f) < PERTO) : t === 'ponte' ? s.world.bridges.some(b => dist(b, f) < PERTO) : (s.works || []).some(w => w.type === t && w.done && !w.dead && dist(w, f) < PERTO) }
  const funciona = (s, f, t) => t === 'ferrariaColetiva' ? (oficina(s, f)?.smelted || 0) > 0 : pronta(s, f, t);
  function custo(s, f, t) { if (t !== 'vala') return Works.DESIGNS[t].cost; const d = vala(s, f, false); return { w: +(.4 * (d ? d.n - d.done : 5)).toFixed(1) } }
  const horas = t => t === 'vala' ? 1.25 : Works.DESIGNS[t].h;
  // Tudo o que é preciso, sem ordem: a verdade do motor. Só `monta` diz o que a pessoa enxerga disso.
  function precisa(s, f, t) {
    const L = Object.entries(custo(s, f, t)).map(([k, q]) => ({ id: 'bem:' + k, tipo: 'juntar', k, q, chave: 'material:' + t })); L.push({ id: 'erguer', tipo: 'erguer', chave: 'erguer' });
    if (t === 'ferrariaColetiva') L.push({ id: 'bem:minerio', tipo: 'juntar', k: 'minerio', q: 1, chave: 'minerio' }, { id: 'saber', tipo: 'saber', op: 'fundir', chave: 'saber' }, { id: 'bem:fogo', tipo: 'juntar', k: 'fogo', q: Ferraria.FQ.w, chave: 'fogo' });
    return L;
  }
  // ---------- o que a pessoa conhece ----------
  const temOp = (s, a, op) => [...(a.tech || [])].some(id => s.tech?.byId.get(id)?.op === op) || op === 'fundir' && !!a.passos?.has('fundi');
  const conhece = (s, a, t, p) => p.chave === 'erguer' || !!a.passos?.has(p.chave) || (p.chave.startsWith('material:') ? !!a.designs?.has(t) || a.passos?.has('erguer:' + t) : temOp(s, a, 'fundir'));
  const imagina = (s, a, t) => t === 'vala' ? a.planted > 0 || !!a.passos?.has('erguer:vala') : !!Works.DESIGNS[t].capital || !!a.designs?.has(t); // obras de uso comum qualquer um pode propor, como em capital-coletivo.js
  const MOSTRA = { digore: ['minerio'], smelt: ['minerio', 'fogo', 'saber'], digditch: ['erguer:vala', 'material:vala'], buildsmithy: ['erguer:ferrariaColetiva', 'material:ferrariaColetiva'] };
  const ensina = x => MOSTRA[x.kind] || (x.kind === 'process' && x.recipe?.op === 'fundir' ? MOSTRA.smelt : ['contribute', 'found', 'construct'].includes(x.kind) && (x.work?.type || x.design) ? ['erguer:' + (x.work?.type || x.design), 'material:' + (x.work?.type || x.design)] : null);
  function olha(s) {
    for (const a of s.agents) { const L = !a.dead && a.task && ensina(a.task); if (!L || a.task.site && dist(a, a.task.site) > VER) continue;
      for (const b of s.agents) if (b === a || b.adult && !b.dead && !b.dentro && dist(a, b) < VER) { const P = b.passos ??= new Set(); for (const c of L) P.add(c); if (b === a && L.includes('saber')) P.add('fundi') } }
  }
  // ---------- o que a pessoa acha que já tem ----------
  const convive = (s, a, m = 12) => [...(a.contactHistory || [])].filter(([id, x]) => s.frame - x.last < m * FPM && s.all[id] && !s.all[id].dead).map(([id]) => s.all[id]);
  const doFundo = (f, b) => b.fund === f.id || f.group >= 0 && b.group === f.group, bensDe = k => k === 'minerio' ? Object.keys(Ferraria.ORE) : k === 'fogo' ? Ferraria.FUEL : [k];
  function tem(s, P, f, t, k) {
    const w = obra(s, f, t), fundo = q => typeof Relatos !== 'undefined' && Relatos.on(s) ? Relatos.qty(s, P, f, q) || 0 : f.stock[q] || 0; // o que está na mão de quem ela encontrou há pouco, à vista
    return bensDe(k).reduce((v, q) => v + (P.stock[q] || 0) + (P.cave?.stock[q] || 0) + fundo(q) + (w?.paid[q] || 0) + convive(s, P, 4).filter(b => doFundo(f, b)).reduce((u, b) => u + (b.stock[q] || 0), 0), 0);
  }
  const traz = (s, P, f, k) => bensDe(k).reduce((v, q) => v + [P, ...convive(s, P).filter(b => doFundo(f, b))].reduce((u, b) => u + (b.rate?.[q] || 0), 0), 0);
  const jazida = (s, P) => (s.world.deposits || []).some(d => Ferraria.ORE[d.res] && d.stock > .6 && (typeof Spots === 'undefined' || Spots.knows(s, P, d))) || typeof MapaFundo !== 'undefined' && !!MapaFundo.minerio(s, P, Ferraria.ORE);
  function ve(s, P, f, t, p) { // feito, quanto falta, e o que fazer
    if (p.tipo === 'erguer') return { feito: pronta(s, f, t), falta: null };
    if (p.tipo === 'saber') { if (temOp(s, P, p.op)) return { feito: true, quem: P.id }; const C = convive(s, P), d = C.find(b => doFundo(f, b) && temOp(s, b, p.op)), x = C.find(b => !doFundo(f, b) && temOp(s, b, p.op)); return d ? { feito: true, quem: d.id } : { feito: false, jeito: x ? 'trazer' : 'aprender', quem: x?.id ?? null } }
    if (pronta(s, f, t) && p.chave.startsWith('material:')) return { feito: true, falta: 0 }; const q = max(0, p.q - tem(s, P, f, t, p.k)); return { feito: q < .05, falta: +q.toFixed(2), jeito: q >= .05 && p.k === 'minerio' && !jazida(s, P) ? 'achar' : 'juntar' };
  }
  // ---------- do fim para o começo ----------
  function monta(s, P, f, t) {
    const L = precisa(s, f, t).filter(p => conhece(s, P, t, p)).map(p => ({ ...p, raro: p.tipo === 'saber' || p.tipo === 'juntar' && !p.chave.startsWith('material:') && traz(s, P, f, p.k) < .02 && !(p.k === 'fogo') })), fim = L.find(p => p.tipo === 'erguer');
    // usar ← erguer ← material: o que serve para usar fica depois da obra, menos o que ninguém daqui garante, que vai para a frente.
    const uso = L.filter(p => p !== fim && !p.chave.startsWith('material:')), mat = L.filter(p => p.chave.startsWith('material:')); const peso = p => p.tipo === 'saber' ? 1 : 0;
    return [...uso.filter(p => p.raro).sort((a, b) => peso(a) - peso(b)), ...mat.sort((a, b) => b.q - a.q), fim, ...uso.filter(p => !p.raro)];
  }
  function demora(s, P, f, t) { const n = max(1, convive(s, P).filter(b => doFundo(f, b)).length * .3 + 1); let v = horas(t) / n; for (const p of monta(s, P, f, t)) { const x = ve(s, P, f, t, p); if (x.feito) continue; v += p.tipo === 'saber' ? 8 : p.tipo === 'juntar' ? min(12, x.falta / max(.1, traz(s, P, f, p.k))) + (x.jeito === 'achar' ? 6 : 0) : 0 } return v }
  function escolhe(s, P, f, o) { return SERVE[o.assunto].filter(t => !(o.prontas || []).includes(t) && liga(s, t) && !funciona(s, f, t) && imagina(s, P, t)).map(t => ({ t, v: demora(s, P, f, t) + (o.plano?.t === t ? -3 : 0) })).sort((a, b) => a.v - b.v)[0]?.t || null }
  const liga = (s, t) => t === 'vala' ? s.cfg.agua !== 0 : t === 'ferrariaColetiva' ? s.cfg.ferraria !== 0 && typeof Ferraria !== 'undefined' : t === 'arquivoColetivo' ? s.cfg.registro !== 0 : t === 'siloColetivo' ? s.cfg.silo !== 0 : t === 'cais' ? s.cfg.cais !== 0 : t === 'moinho' ? s.cfg.taxaMoagem !== 0 : true;
  function pensador(s, f, o) { const C = s.cons?.F?.[f.id], P = C && Object.values(C.goodRegimes || {}).concat(C.regime).includes('plano') ? s.all[C.planner] : null; if (P && !P.dead && o.sabem.has(P.id)) return P; const q = s.all[o.por]; if (q && !q.dead && doFundo(f, q)) return q; return s.agents.filter(a => !a.dead && a.adult && doFundo(f, a) && o.sabem.has(a.id)).sort((a, b) => (b.viveu?.[o.assunto] || 0) - (a.viveu?.[o.assunto] || 0) || a.id - b.id)[0] || null }
  function anda(s, f, o) {
    const P = pensador(s, f, o); if (!P) { o.plano = null; return } let pl = o.plano;
    if (pl && funciona(s, f, pl.t)) { (o.prontas ??= []).push(pl.t); tally(s, 'pronta'); tally(s, 'pronta_' + pl.t); s.emit('rule', P.id, 'Fundo ' + (f.id + 1) + ': ' + nomeObra(pl.t) + ' funcionando, como o objetivo "' + Objetivos.ASSUNTO[o.assunto].nome + '" pedia.', 1, f.x, f.y); pl = o.plano = null }
    if (!pl || pl.por !== P.id) { const t = escolhe(s, P, f, o); if (!t) { o.plano = null; return } if (pl) tally(s, pl.t === t ? 'outra_cabeca' : 'outro_fim'); else { tally(s, 'plano'); tally(s, 'plano_' + t) }
      pl = o.plano = { t, por: P.id, desde: s.frame, L: monta(s, P, f, t), achados: [], atual: null } }
    const estado = () => { for (const p of pl.L) { const x = ve(s, P, f, pl.t, p); if (x.feito && !p.feito) { p.quando = s.frame; tally(s, 'passo') } Object.assign(p, x) } }; estado();
    // Chegou ao ponto em que o passo esquecido faz falta: antes de erguer, o material; depois de erguer, o que falta para usar.
    const ergueu = pronta(s, f, pl.t), sobra = pl.L.filter(p => !p.feito && p.id !== 'erguer');
    for (const p of precisa(s, f, pl.t)) if (!pl.L.some(x => x.id === p.id) && (p.chave.startsWith('material:') ? !ergueu : ergueu && !sobra.length)) { const x = ve(s, P, f, pl.t, p); if (x.feito) continue; (P.passos ??= new Set()).add(p.chave); const i = pl.L.findIndex(q => q.id === 'erguer'); pl.L.splice(ergueu ? pl.L.length : i, 0, { ...p, ...x, achado: s.frame }); pl.achados.push(p.id); tally(s, 'descobriu'); if (ergueu) break }
    // O passo da vez: o primeiro que falta. Se em quatro minutos nada diminuiu, fica de lado por outros quatro e o seguinte anda.
    const vez = () => pl.L.find(p => !p.feito && !(p.parado > s.frame)) || pl.L.find(p => !p.feito) || null, comeca = p => { if (p && p.id !== pl.atual) { p.inicio = s.frame; p.antes = p.falta } pl.atual = p?.id ?? null }; comeca(vez());
    const p = pl.L.find(p => p.id === pl.atual); if (!p || p.id === 'erguer' || s.frame - p.inicio < PARADO) return;
    if (p.falta != null && p.falta < p.antes) { p.inicio = s.frame; p.antes = p.falta } else { p.parado = s.frame + PARADO; tally(s, 'parou'); pl.atual = null; comeca(vez()) }
  }
  function minute(s) { if (!on(s)) return; olha(s); for (const f of s.world.funds) if (f.built) for (const o of f.objetivos || []) if (SERVE[o.assunto]?.length) anda(s, f, o) }
  // Quem sabe de um passo que falta no plano conta a quem planeja.
  function meet(s, a, b) {
    if (!on(s)) return; for (const [q, P] of [[a, b], [b, a]]) { const f = P.fund != null ? s.world.funds[P.fund] : null; for (const o of f?.objetivos || []) { const pl = o.plano; if (pl?.por !== P.id || !o.sabem.has(q.id) || Lang.intel(a, b) < .35) continue; const p = precisa(s, f, pl.t).find(p => !pl.L.some(x => x.id === p.id) && conhece(s, q, pl.t, p)); if (!p) continue; (P.passos ??= new Set()).add(p.chave); pl.L = monta(s, P, f, pl.t).map(x => ({ ...x, ...(pl.L.find(y => y.id === x.id) || {}) })); (pl.contaram ??= []).push({ quem: q.id, id: p.id }); tally(s, 'contaram') } }
  }
  // ---------- agir ----------
  const atual = o => o?.plano ? o.plano.L.find(p => p.id === o.plano.atual && !p.feito) || null : null;
  const COLHE = new Set(['gather', 'extract', 'digore', 'clear', 'mineCave', 'collect', 'market', 'deposit']), SABER = { aprender: new Set(['tinker', 'studyManual', 'praticarTec', 'apprentice']), trazer: new Set(['apprentice', 'market', 'feast', 'makePactNote']) }, CONSTROI = new Set(['found', 'contribute', 'construct', 'buildsmithy', 'digditch', 'buildarchive']);
  const deObra = o => o.kind === 'digditch' ? 'vala' : o.kind === 'buildsmithy' ? 'ferrariaColetiva' : o.kind === 'buildarchive' ? 'arquivoColetivo' : o.work?.type || o.design || null;
  // true: serve ao passo da vez; false: é de outro passo ou de outra obra; null: não tem a ver com o plano, vale o assunto.
  function serve(s, ob, o) {
    const p = atual(ob); if (!p) return null; if (CONSTROI.has(o.kind)) return deObra(o) === ob.plano.t && (p.tipo === 'erguer' || o.kind === 'contribute' && o.give === p.k);
    if (p.tipo === 'juntar' && COLHE.has(o.kind)) { const k = o.r || o.res || o.site?.res || o.good; if (k && bensDe(p.k).includes(k)) return true } if (p.k === 'minerio' && p.jeito === 'achar' && o.kind === 'roam') return true; if (p.tipo === 'saber' && SABER[p.jeito]?.has(o.kind)) return true; if (p.k === 'minerio' && o.kind === 'digore') return true;
    if (!pronta1(ob) && (o.kind === 'smelt' || o.kind === 'forge')) return false; return null;
  }
  const pronta1 = ob => ob.plano.L.find(p => p.id === 'erguer')?.feito;
  function bens(s, ob) { const p = atual(ob); return p?.tipo === 'juntar' && p.jeito !== 'achar' ? bensDe(p.k) : null }
  function falta(s, P, f, k) { if (!on(s)) return 0; let v = 0; for (const o of f.objetivos || []) { const p = atual(o); if (o.plano?.por === P.id && p?.tipo === 'juntar' && bensDe(p.k).includes(k)) v = max(v, min(1, (p.falta || 0) / p.q)) } return v }
  // Para o encargo: a obra a que o bem serve, quanto falta e o passo que veio antes.
  function encargo(s, f, k) { if (!on(s)) return null; for (const o of f?.objetivos || []) { const p = atual(o); if (p?.tipo === 'juntar' && bensDe(p.k).includes(k)) { const L = o.plano.L, i = L.indexOf(p), a = L.slice(0, i).reverse().find(x => x.feito); return { objetivo: o.assunto, texto: nomeObra(o.plano.t), falta: p.falta, depois: a ? diz(s, o.plano, a, true) : null } } } return null }
  // ---------- dizer ----------
  const num = x => (round(x * 10) / 10).toString().replace('.', ',');
  function diz(s, pl, p, feito = false) { return p.tipo === 'erguer' ? 'erguer ' + nomeObra(pl.t) : p.tipo === 'saber' ? feito || p.feito ? 'alguém que saiba fundir' + (p.quem != null ? ' (' + (s.all[p.quem]?.name || '?') + ')' : '') : p.jeito === 'trazer' ? 'trazer de fora quem saiba fundir' + (p.quem != null ? ' (' + (s.all[p.quem]?.name || '?') + ')' : '') : 'aprender a fundir' : p.jeito === 'achar' && !feito ? 'achar ' + nomeBem(s, p.k) : 'juntar ' + nomeBem(s, p.k) + (!feito && p.falta > 0 ? ' (faltam ' + num(p.falta) + ')' : '') }
  function texto(s, o) { const pl = o.plano; if (!on(s) || !pl) return ''; const at = atual(o); return 'Caminho pensado por ' + (s.all[pl.por]?.name || 'alguém') + ' até ' + nomeObra(pl.t) + ': ' + pl.L.map(p => (p.feito ? '✓ ' : p === at ? 'agora, ' : '') + diz(s, pl, p) + (p.achado ? ' [descobriu no caminho]' : '')).join(' → ') }
  function summary(s) { const o = {}; for (const k in s.tot || {}) if (k.startsWith('pas_')) o[k.slice(4)] = +s.tot[k].toFixed(2); return o }
  return { on, SERVE, precisa, conhece, imagina, monta, demora, escolhe, anda, minute, meet, olha, atual, serve, bens, falta, encargo, diz, texto, pronta, funciona, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Passos', ordem: 276, mod: Passos });
