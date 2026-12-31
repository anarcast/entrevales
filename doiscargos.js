/* doiscargos.js — Quem reparte no grupo e quem planeja o fundo (RF-23, #740: "os dois cargos não se falam").
   O grupo pode ter um chefe reconhecido em "partilha" (polity.js) e o fundo dele, um planejador (conselhos.js). Podem ser:
     a mesma pessoa;  duas que se dão bem;  duas que brigam (pouca confiança entre elas, ou querem cuidar de assuntos diferentes sem se dar bem).
   BRIGA: cada um obedece a quem reconhece mais. Para quem reconhece mais o chefe, o pedido do planejador pesa menos, na proporção dos dois.
   FIM DA BRIGA, depois de 6 min: se a maioria reconhece mais o chefe, o planejador sai e outro assume; se reconhece mais o planejador, esses
   deixam de seguir o chefe na partilha (ESPELHO: quem perde o reconhecimento perde o lugar, seja qual dos dois for). Sem maioria, a briga segue.
   Só há briga onde os dois cargos existem e são de pessoas diferentes. Sem sorteio. cfg.doisCargos=0 desliga. Medidas: s.tot.dois_*. */
var DoisCargos = (() => {
  'use strict';
  const { min, max } = Math, FPM = 120, BRIGA = 6 * FPM;
  const on = s => s.cfg.doisCargos !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['dois_' + k] = (t['dois_' + k] || 0) + n };
  const assunto = a => { let k = null, v = .15; for (const t in a.viveu || {}) if (a.viveu[t] > v) { v = a.viveu[t]; k = t } return k };
  const diz = (s, f, quem, texto) => s.events.push({ tick: s.tick, frame: s.frame, type: 'vote', agent: quem.id, text: 'Fundo ' + (f.id + 1) + ': ' + texto });
  // O grupo a que o fundo pertence, ou aquele de que é a maioria dos que o usam.
  function grupo(s, f, ms) {
    if (f.group >= 0) return s.groups.find(g => g.id === f.group) || null;
    const n = new Map(); for (const a of ms) if (a.group >= 0) n.set(a.group, (n.get(a.group) || 0) + 1);
    for (const [id, x] of n) if (x * 2 > ms.length) return s.groups.find(g => g.id === id) || null;
    return null;
  }
  // Quanto b reconhece x para repartir: a confiança que tem nele, mais a parte da deferência que lhe dá na partilha.
  function reconhece(b, x) {
    if (b === x) return 1.5; const D = b.defer?.partilha; let t = .5; if (D) for (const v of D.values()) t += v;
    return Social.rel(b, x.id) + (D?.get(x.id) || 0) / t;
  }
  function entre(H, P) {
    const laço = min(Social.rel(H, P.id), Social.rel(P, H.id)), h = assunto(H), p = assunto(P);
    return laço < .4 || h && p && h !== p && laço < .6 ? 'briga' : laço > .6 ? 'ajuda' : 'cada um';
  }
  // Chamado por conselhos.js quando o plano roda. Devolve quem planeja, ou null se saiu.
  function passa(s, f, C, ms, P) {
    if (!on(s)) return P;
    const gov = grupo(s, f, ms)?.gov?.partilha, H = gov?.mode === 'chefe' ? s.all[gov.holders[0]] : null;
    if (!H || H.dead) { C.dois = null; return P }
    if (H === P) { C.dois = { tipo: 'mesma', H: H.id, P: P.id }; return P }
    const tipo = entre(H, P), v = C.dois, mesmo = v && v.H === H.id && v.P === P.id && v.tipo === tipo;
    const D = C.dois = mesmo ? v : { tipo, H: H.id, P: P.id, desde: s.frame };
    if (tipo !== 'briga') { D.peso = null; return P }
    if (!mesmo) { tally(s, 'briga'); diz(s, f, H, H.name + ', que reparte no grupo, e ' + P.name + ', que planeja o fundo, não se entendem. Cada um segue quem reconhece mais.') }
    D.peso = new Map(); const doH = [], doP = [];
    for (const b of ms) { const h = reconhece(b, H), p = reconhece(b, P); D.peso.set(b.id, min(1, 2 * p / max(.01, h + p))); if (h > p) doH.push(b); else if (p > h) doP.push(b) }
    D.chefe = doH.length; D.plano = doP.length; tally(s, 'segueChefe', doH.length);
    if (s.frame - D.desde < BRIGA) return P;
    if (doH.length * 2 > ms.length) {
      C.planner = null; C.tenure = 0; C.skimmed = 0; C.entrenched = false; C.dois = null; (C.naoPlaneja ??= new Map()).set(P.id, s.frame + 2 * BRIGA);
      tally(s, 'saiPlano'); diz(s, f, H, P.name + ' deixou de planejar: ' + doH.length + ' de ' + ms.length + ' seguiam ' + H.name + '.'); return null;
    }
    if (doP.length * 2 > ms.length) {
      for (const b of doP) { const m = b.defer?.partilha; if (m?.has(H.id)) m.set(H.id, m.get(H.id) * .5); if (b !== P) Polity.addDefer(b, P, 'partilha', .3) }
      D.desde = s.frame; tally(s, 'saiChefe'); diz(s, f, P, doP.length + ' de ' + ms.length + ' ficaram com ' + P.name + ' e deixaram de seguir ' + H.name + ' na partilha.');
    }
    return P;
  }
  const peso = (s, C, a) => on(s) && C.dois?.peso ? C.dois.peso.get(a.id) ?? 1 : 1;
  const fora = (s, C, a) => (C.naoPlaneja?.get(a.id) || 0) > s.frame;
  function texto(s, C) {
    const D = C?.dois; if (!on(s) || !D || C.planner !== D.P) return ''; const h = s.all[D.H]?.name, p = s.all[D.P]?.name;
    return D.tipo === 'mesma' ? h + ' reparte no grupo e planeja o fundo' : D.tipo === 'ajuda' ? h + ' reparte no grupo e se dá bem com ' + p + ', que planeja o fundo'
      : D.tipo === 'briga' ? h + ' e ' + p + ' brigam: ' + (D.chefe || 0) + ' seguem ' + h + ' e ' + (D.plano || 0) + ' seguem ' + p : h + ' reparte no grupo e ' + p + ' planeja o fundo, cada um por si';
  }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('dois_')));
  return { on, passa, peso, fora, entre, reconhece, texto, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'doiscargos', ordem: 303, mod: DoisCargos });
