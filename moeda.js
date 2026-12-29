/* moeda.js — Medidor da escada monetária (SPEC §6 e §7). SÓ LEITURA: não escolhe regime, não muda decisão nem usa s.rng.
   As "marcas" de crédito (s.tokens: promessa de comida emitida por alguém e entregue a um terceiro) já circulam; este módulo mede,
   a cada minuto, o que a escada do SPEC §7 precisa saber antes de qualquer política:
     circulação  valor das marcas vivas e fração em mãos de quem não as emitiu (fiduciário);
     reserva     comida em posse dos emissores ÷ valor que devem (cobertura emergente; <1 = reserva fracionária de fato);
     entesouro   fração do valor fiduciário parada há mais de HOARD_MIN minutos com o mesmo portador (preferência por liquidez, §6);
     velocidade  trocas de marca por minuto por unidade de valor em circulação;
     corrida     calotes ÷ (calotes + resgates) nos últimos 10 min, com piso de eventos.
   Saída: s.moeda (estado corrente), s.moeda.hist (série a cada 5 min) e s.tot.moedaPico* (extremos). cfg.moeda=0 desliga. */
const Moeda = (() => {
  'use strict';
  const FPM = 120, HOARD_MIN = 10, WIN = 10, MIN_EV = 3;
  function init(s) { s.moeda = { vivo: 0, fidu: 0, cobertura: null, emissores: 0, fracionarios: 0, entesouro: 0, velocidade: 0, corrida: 0, ev: [], hist: [] } }
  function minute(s) {
    if (s.cfg.moeda === 0 || !s.moeda) return;
    const M = s.moeda, tmin = s.frame / FPM, A = s.acc || {};
    let vivo = 0, fidu = 0, parado = 0;
    const dev = new Map();
    for (const t of s.tokens || []) {
      if (t.dead) continue;
      const v = t.value || 0; vivo += v;
      dev.set(t.issuer, (dev.get(t.issuer) || 0) + v);
      if (t.holder !== t.issuer) {
        fidu += v;
        if (t.heldSince == null || t.heldBy !== t.holder) { t.heldBy = t.holder; t.heldSince = tmin }
        if (tmin - t.heldSince >= HOARD_MIN) parado += v;
      }
    }
    let reserva = 0, devido = 0, frac = 0;
    for (const [id, v] of dev) {
      const b = s.all[id]; if (!b || b.dead) continue;
      const food = s.econ.foodOf(b.stock) + (b.cave ? s.econ.foodOf(b.cave.stock) : 0);
      reserva += Math.min(food, v); devido += v; if (food < v) frac++;
    }
    // Velocidade e corrida por diferenças do acumulador (acc é zerado por minuto de métrica em alguns relatórios: uso contadores próprios).
    const T = s.tot ??= {}, mv = T.moedaMoves || 0, cur = { mv: A.tokenMoves || 0, red: A.redeemed || 0, def: A.defaults || 0 };
    const last = M._last || cur; M._last = cur;
    const dmv = Math.max(0, cur.mv - last.mv), dred = Math.max(0, cur.red - last.red), ddef = Math.max(0, cur.def - last.def);
    M.ev.push([tmin, dred, ddef]); while (M.ev.length && tmin - M.ev[0][0] > WIN) M.ev.shift();
    const R = M.ev.reduce((x, e) => x + e[1], 0), D = M.ev.reduce((x, e) => x + e[2], 0);
    M.vivo = vivo; M.fidu = fidu; M.emissores = dev.size; M.fracionarios = frac;
    M.cobertura = devido > 1e-9 ? reserva / devido : null;
    M.entesouro = fidu > 1e-9 ? parado / fidu : 0;
    M.velocidade = vivo > 1e-9 ? dmv / vivo : 0;
    M.corrida = R + D >= MIN_EV ? D / (R + D) : 0;
    T.moedaMoves = mv + dmv;
    T.moedaPicoVivo = Math.max(T.moedaPicoVivo || 0, vivo);
    T.moedaPicoCorrida = Math.max(T.moedaPicoCorrida || 0, M.corrida);
    if (Math.floor(tmin) % 5 === 0 && M.hist.at(-1)?.t !== Math.floor(tmin)) {
      M.hist.push({ t: Math.floor(tmin), vivo: +vivo.toFixed(2), fidu: +fidu.toFixed(2), cobertura: M.cobertura == null ? null : +M.cobertura.toFixed(2), entesouro: +M.entesouro.toFixed(2), corrida: +M.corrida.toFixed(2) });
      if (M.hist.length > 120) M.hist.shift();
    }
  }
  function summary(s) { const { _last, ev, hist, ...r } = s.moeda || {}; return typeof UnidadeConta!=='undefined'&&UnidadeConta.on(s)?{...r,unidades:UnidadeConta.summary(s)}:r }
  return { init, minute, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Moeda', ordem: 100, mod: Moeda });