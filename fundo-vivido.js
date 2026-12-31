/* fundo-vivido.js — Guardar em casa ou pôr no fundo, pelo que cada um viveu; meta de reserva votada (RF-1, #713).
   Medido antes (ensaios/scripts/medir-fluxo-fundo.cjs): entrava menos de 0,2 de comida por pessoa em 17 min, porque só se oferecia a colheita daquele
   minuto e só ao fundo ao qual já se estava ligado; de 24% a 39% dos adultos tinham sobra em casa, mas só 4% a 5% tinham sobra e fundo.
   VIVIDO: a.fundoViv (fundo → {dep, rec, foi, veio, guarda}): quanto pôs e recebeu, quantas vezes foi e quanto disso valeu (à toa conta contra), e como o
   fundo conserva, visto por quem esteve lá. Apaga aos poucos. a.aperto: quanto a pessoa passou falta há pouco. Quem nunca foi usa a confiança em quem usa.
   DECISÃO: uma unidade em casa vale menos quanto mais já se tem, e estraga; no fundo vale o que ele costuma devolver a mim quando preciso, mais o que
   ajuda quem encontrei com fome, menos a viagem (e a de volta). Põe-se até as duas se igualarem. Vale também para o que já está guardado em casa,
   se a pessoa está nela, e para um fundo conhecido ao qual ainda não se liga.
   PRODUZIR: quem quer o fundo cheio também busca comida para ele, e não só até ter a sua (puxa, somado ao valor de coletar, caçar, plantar e colher).
   TIRAR: abaixo da reserva combinada, quem tira desconta o que a comida faria no fundo (deixa); quem tem fome leva assim mesmo.
   META: os que estão junto do fundo propõem e votam quanto guardar por pessoa. Cada um quer mais se passou falta, se o frio vem aí e se o fundo lhe devolve.
   Só se reúnem se a mudança vale a pena para alguém. Sem voto, vale o costume antigo. Nada aqui cria comida. Sem s.rng. cfg.fundoVivido=0 desliga.
   Medidas: s.tot.vividoOferta, vividoDeCasa, vividoNovo (primeira vez num fundo), metaVotos, metaMuda. */
var FundoVivido = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120, T = 8, ALCANCE = 450;
  const clamp = (x, l = 0, h = 1) => min(h, max(l, x)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const on = s => s.cfg.fundoVivido !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const novo = () => ({ dep: 0, rec: 0, foi: 0, veio: 0, guarda: null });
  const de = (a, f) => a.fundoViv?.get(f.id);
  function nota(a, f) { const m = a.fundoViv ??= new Map(); let v = m.get(f.id); if (!v) m.set(f.id, v = novo()); return v }
  const precisa = (s, a) => { let n = 1 + (a.pregnant ? .6 : 0); for (const id of a.kids || []) { const k = s.all[id]; if (k && !k.dead && !k.adult && k.cave === a.cave) n += .5 } return n };
  const emCasa = (s, a) => s.econ.foodOf(a.stock) + (CavernaUso.inside(a) || !CavernaUso.on(s) ? s.econ.foodOf(a.cave.stock) : 0);
  // ---------- viver ----------
  function pos(s, a, f, r, q) { if (on(s) && s.econ.FOOD.includes(r)) nota(a, f).dep += q }
  function foi(s, a, f, r, q) {
    if (!on(s) || !s.econ.FOOD.includes(r)) return;
    const v = nota(a, f), peso = a.energy < 60 || emCasa(s, a) < 1 ? 1 : .4; // falhar na hora da falta marca mais
    v.foi += peso; v.veio += peso * min(1, q / .5); v.rec += q;
  }
  // Confiança em quem usa o fundo, para quem ainda não tem história com ele.
  function fama(s, a, f) {
    let v = 0, n = 0; for (const id of f.depositors.keys()) { const b = s.all[id]; if (b && b !== a && !b.dead) { v += Social.rel(a, b.id); n++ } }
    return n ? v / n : .4;
  }
  // Uma só confiança, de 0 a 1: idas que valeram e comida que voltou, contra as idas à toa e o que pus e não voltou.
  function conta(s, a, f) { const v = de(a, f) || novo(); return { chance: (v.veio + min(v.rec, v.dep) + 2 * fama(s, a, f)) / (v.foi + v.dep + 2), guarda: v.guarda ?? 1, historia: v.foi + v.dep } }
  const pega = (s, a, f) => (!f.quota || f.quota.cap > 0) && Social.allow(s, a, f, 'f', true, { f: 1 }) > 0; // barrado por vigia ou boicote não põe; de resto, qualquer um
  // ---------- depositar ----------
  // O valor de mais uma unidade para quem tem h por boca, e para quem passa fome: a mesma curva de Economy.values.
  const valor = h => .16 + 2.3 * Math.exp(-h / 2.8), FOME = valor(0) + 1;
  // O que uma unidade faz em casa e no fundo, para esta pessoa, hoje. x = quanto por pessoa o fundo já tem.
  function pesa(s, a, f, h, n) {
    const c = conta(s, a, f), rot = clamp(s.cfg.spoilage * .8, 0, .9), dura = k => Math.pow(1 - rot * k, T), falta = min(1, a.aperto || 0);
    const duraCasa = dura(Economy.storageKeep(s, a.cave)), casa = x => duraCasa * valor(max(0, h - x) / n);
    let fome = 0, vistos = 0; // só quem encontrei há pouco
    for (const [id, x] of a.contactHistory || []) { if (s.frame - x.last > 4 * FPM) continue; const b = s.all[id]; if (!b || b.dead || b.fund !== f.id && !(f.group >= 0 && b.group === f.group)) continue; vistos++; if (b.energy < 60) fome++ }
    const q0 = vistos ? fome / vistos : 0, w = vistos ? (s.cfg.altruism ?? 1) * (a.solidarity ?? .5) : 0, volta = c.chance * .63 * .0031 * dist(a.cave, f) / 2.45; // buscar de volta: uma viagem por mão cheia
    const fundo = x => dura(c.guarda) * (c.chance * (falta * FOME + (1 - falta) * valor(x)) + w * (q0 * FOME + (1 - q0) * valor(x))) - volta;
    return { casa, fundo };
  }
  function vale(s, a, f, h, n, livre) {
    const { casa, fundo } = pesa(s, a, f, h, n), ganho = fundo(h / n), P = .1; let q = 0, v = 0;
    // Ir custa o mesmo que nas outras idas ao fundo (economy.js).
    const ida = .05 + .63 * (.0031 * s.world.reach(a, f) + .00055 * s.world.reach(a.cave, f));
    while (q + P <= livre + 1e-9) { const x = P * (ganho * Math.exp(-q / 2.8) - casa(q + P)); if (x <= 0) break; v += x; q += P }
    return v > ida ? { f, q, v: v - ida } : null;
  }
  function oferta(s, a, meu, plan, parcels, add) {
    if (!a.adult || a.energy < 50 || s.frame < (a.fundoVivAt || 0)) return; a.fundoVivAt = s.frame + FPM / 2;
    for (const p of parcels.values()) if (p.to.kind === 'fund') return;
    const E = s.econ, n = precisa(s, a), emcasa = dist(a, a.cave) < 65 && CavernaUso.localBag(a), mao = {}, casa = {}; let h = 0, tm = 0, tc = 0;
    for (const k of E.FOOD) {
      const seme = a.seedKeep?.[k] || 0, m = max(0, a.stock[k] - (plan.shared[k] || 0)), c = a.cave.stock[k] || 0; h += max(0, m + c - seme);
      if (E.unit(k)) continue; let x = max(0, m + c - seme); const xm = min(m, x); if (xm > 1e-6) { mao[k] = xm; tm += xm } x -= xm;
      if (emcasa && x > 1e-6 && a.cave.owner === a) { casa[k] = min(c, x); tc += casa[k] }
    }
    // Em casa fica o de sempre: duas unidades por boca, mais o risco do frio e da seca, mais a refeição de quem está cansado.
    const piso = n * (2 + risco(s, a)) + max(0, 80 - a.energy) / 40, livre = min(tm + tc, h - piso);
    if (livre < .1) return;
    let best = null;
    for (const f of s.world.funds) {
      if (!f.built || !pega(s, a, f) || dist(a.cave, f) > ALCANCE) continue;
      const rel = typeof Relatos !== 'undefined' && Relatos.on(s) ? (Relatos.report(a, 'fundo:' + f.id) ? Relatos.stock(s, a, f) : f === meu ? {} : null) : f.stock;
      if (!rel) continue; // não se leva comida a um fundo de que nunca se soube
      let tem = 0; for (const k of E.FOOD) tem += rel[k] || 0;
      const cabe = min(Economy.FUND_CAP[f.level] - E.load(rel), alvo(s, f) - tem); if (cabe < .1) continue;
      const v = vale(s, a, f, h, n, min(livre, cabe)); if (v && (!best || v.v > best.v)) best = v;
    }
    if (!best) return;
    const { f, q } = best, dm = min(q, tm), dc = min(q - dm, tc), corta = (g, t, x) => Object.fromEntries(Object.entries(g).map(([k, y]) => [k, y * x / t]));
    if (!de(a, f)) tally(s, 'vividoNovo');
    tally(s, 'vividoOferta', q); if (dc > .01) tally(s, 'vividoDeCasa', dc);
    if (dm > .01) add(f, corta(mao, tm, dm), { voluntary: true, output: q }, 'common');
    if (dc > .01) add(f, corta(casa, tc, dc), { voluntary: true, output: q }, 'common', 'cave');
  }
  // Produzir para o fundo: comida que não falta em casa ainda vale o que faria lá, menos a viagem. Só para quem usa um fundo abaixo do combinado,
  // pelo que a pessoa sabe dele. O quanto vem da comida que ela costuma trazer por turno (a.outE).
  const BUSCA = new Set(['gather', 'hunt', 'harvest', 'plant']);
  function puxa(s, a, o) {
    if (!on(s) || !BUSCA.has(o.kind) || o.kind === 'gather' && !s.econ.FOOD.includes(o.r) || !a.adult || a.fund == null) return 0;
    if (a.fundoPuxa && s.frame < a.fundoPuxa.ate) return a.fundoPuxa.v; let v = 0; const f = s.world.funds[a.fund];
    if (f?.built && pega(s, a, f)) {
      const rel = typeof Relatos !== 'undefined' && Relatos.on(s) ? Relatos.stock(s, a, f) : f.stock; let tem = 0; for (const k of s.econ.FOOD) tem += rel[k] || 0;
      if (tem < alvo(s, f)) { const n = precisa(s, a), h = s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock), { casa, fundo } = pesa(s, a, f, h, n), q = min(1.5, a.outE || .5), ida = .05 + .63 * .00365 * s.world.reach(a.cave, f); v = max(0, q * (fundo(tem / max(1, usam(s, f).length)) - casa(0)) - ida) }
    }
    a.fundoPuxa = { v, ate: s.frame + FPM / 2 }; return v;
  }
  // Tirar é o espelho de pôr: abaixo do que se combinou guardar, a comida que levo deixa de fazer lá o que faria por mim e pelos outros.
  // Quem tem fome leva assim mesmo, porque para ela a comida vale mais. Sem reserva combinada, nada muda.
  function deixa(s, a, f, r, q) {
    if (!on(s) || !f.meta || !a.adult || !s.econ.FOOD.includes(r) || a.energy < 40) return 0;
    const rel = typeof Relatos !== 'undefined' && Relatos.on(s) ? Relatos.stock(s, a, f) : f.stock; let tem = 0; for (const k of s.econ.FOOD) tem += rel[k] || 0;
    const sobra = max(0, tem - alvo(s, f)), falta = max(0, q - sobra); if (falta <= 0) return 0;
    const n = precisa(s, a), h = s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock); return falta * max(0, pesa(s, a, f, h, n).fundo(tem / max(1, usam(s, f).length)));
  }
  // ---------- meta de reserva ----------
  const usam = (s, f) => s.agents.filter(a => a.adult && !a.dead && (a.fund === f.id || f.group >= 0 && a.group === f.group));
  const alvo = (s, f) => { const n = max(1, usam(s, f).length); return min(Economy.FUND_CAP[f.level], f.meta ? f.meta.porPessoa * n : 1 + (n - 1) * .6) };
  const risco = (s, a) => (typeof Marcador !== 'undefined' ? Marcador.winterRisk(s, a) : 0) + (typeof Pluvio !== 'undefined' ? Pluvio.dryRisk(s, a) : 0);
  // Quanto cada um quer no fundo, por pessoa: até o ponto em que mais uma unidade lá valeria menos do que em casa. Frio e seca à vista pedem mais.
  function deseja(s, a, f) {
    const n = precisa(s, a), h = s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock), { casa, fundo } = pesa(s, a, f, h, n), c = casa(0), r = risco(s, a);
    let x = 0; while (x < 3 && fundo(max(0, x - r)) > c) x += .1; return +x.toFixed(1);
  }
  function vota(s, f) {
    const M = usam(s, f), P = M.filter(a => dist(a, f) < 260); if (P.length < max(3, .4 * M.length)) return;
    const atual = f.meta?.porPessoa ?? alvo(s, f) / max(1, M.length), D = P.map(a => deseja(s, a, f));
    let i = 0; for (let j = 1; j < P.length; j++) if (Math.abs(D[j] - atual) * (1 + (P[j].status || 0)) > Math.abs(D[i] - atual) * (1 + (P[i].status || 0))) i = j;
    const prop = +D[i].toFixed(2); if (Math.abs(prop - atual) < .25) return;
    const sim = D.filter(d => Math.abs(d - prop) < Math.abs(d - atual)).length; tally(s, 'metaVotos');
    if (sim <= P.length / 2) { f.metaRecusada = { porPessoa: prop, sim, votos: P.length, quando: s.frame }; return }
    f.meta = { porPessoa: prop, por: P[i].id, sim, votos: P.length, quando: s.frame, usam: M.length, estacao: s.climate?.season ?? null }; tally(s, 'metaMuda');
    s.emit('rule', P[i].id, 'Quem usa o fundo ' + (f.id + 1) + ' decidiu guardar ' + prop.toFixed(1).replace('.', ',') + ' de comida por pessoa (' + sim + ' de ' + P.length + ' votos).', 1, f.x, f.y);
  }
  function minute(s) {
    if (!on(s)) return;
    for (const a of s.agents) {
      const h = s.econ.foodOf(a.stock) + s.econ.foodOf(a.cave.stock); a.aperto = .93 * (a.aperto || 0) + (h < .7 * precisa(s, a) || a.energy < 45 ? .07 : 0);
      if (a.fundoViv) for (const [id, v] of a.fundoViv) { v.dep *= .97; v.rec *= .97; v.foi *= .97; v.veio *= .97; if (!s.world.funds[id]?.built || v.dep + v.foi < .02 && v.guarda == null) a.fundoViv.delete(id) }
    }
    const m = Math.round(s.frame / FPM);
    for (const f of s.world.funds) {
      if (!f.built) { if (f.meta) f.meta = null; continue }
      for (const a of s.agents) if (a.adult && dist(a, f) < 65) { const v = nota(a, f), k = Economy.storageKeep(s, f); v.guarda = v.guarda == null ? k : .7 * v.guarda + .3 * k } // vê como a comida está
      if ((m + f.id) % 3 === 0) vota(s, f);
    }
  }
  const metaPorPessoa = (s, f) => on(s) && f?.meta ? f.meta.porPessoa : 1.5;
  function summary(s) { const t = s.tot || {}; return { ofertas: +(t.vividoOferta || 0).toFixed(2), deCasa: +(t.vividoDeCasa || 0).toFixed(2), primeiras: t.vividoNovo || 0, metas: s.world.funds.filter(f => f.built && f.meta).map(f => f.meta.porPessoa), votos: t.metaVotos || 0, mudancas: t.metaMuda || 0 } }
  return { on, pos, foi, conta, pesa, oferta, puxa, deixa, alvo, deseja, vota, minute, metaPorPessoa, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'FundoVivido', ordem: 264, mod: FundoVivido });
