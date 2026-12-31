/* terra-mexida.js — Cavar, aterrar, conter e abrir passagem na encosta (MV-16 e MV-17, #921 e #922; docs/planos/SPEC_MUNDO_VIVO_E_SOBREVIVENCIA.md §17 e §18).
   Só no mundo novo com ladeira (cfg.mundo=2). cfg.terraMexida=0 desliga; cfg.passagens=0 desliga só as passagens.
     A TERRA SE CONTA  mudar um degrau num lote move 6 cargas. O que sai de um lote entra em outro ou fica num monte: soma(degraus)×6 + montes = 0, sempre.
     LIMITE   aterro solto segura 1 degrau. Mais que isso, sem pedra ou madeira na borda, desce na chuva para o lote vizinho mais baixo.
     PASSAGEM quem anda guarda onde o barranco e a ladeira lhe custam caro, ou o fazem dar volta. Dali vem a vontade de abrir degraus, escada, corda ou rampa, e o valor é o caminho poupado.
     SABER    ninguém nasce sabendo: a ideia vem de tanto penar no mesmo lugar com o material à mão, ou de ver uma passagem feita por outro.
     GASTO    degrau de terra some na chuva; corda e escada gastam com o tempo e o uso; pedra dura. Conserta-se com o mesmo ato.
   Medidas em s.tot.tm_*. */
var TerraMexida = (() => {
  'use strict';
  const { min, max, floor, hypot, abs, round, exp } = Math, FPM = 120, CARGA = 6, CONTIDO = 3, ESQUECE = .98, /* meia lembrança em 35 min, um ano */ cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, KINDS = new Set(['abrirpassagem', 'mexerterra', 'pontecorda']), VAOCORDA = 27;
  const on = s => !!s.world.novo && !!s.world.ladeira && s.cfg.terraMexida !== 0, passa = s => on(s) && s.cfg.passagens !== 0, tally = (s, k, n = 1) => { const t = s.tot ??= {}; t['tm_' + k] = (t['tm_' + k] || 0) + n };
  /* passo: velocidade por degrau; mat: bens por degrau; max: quantos degraus vence; t: trabalho por degrau; chuva e uso: desgaste por minuto e por passagem; carga: serve a quem vai carregado. */
  const TIPOS = {
    degraus: { nome: 'degraus cortados na terra', passo: .6, mat: {}, max: 2, t: .45, chuva: .07, uso: .0015, carga: true, cava: true },
    pedra: { nome: 'uma escada de pedra', passo: .7, mat: { s: 1.5 }, max: 6, t: .7, chuva: .004, uso: .0002, carga: true },
    escada: { nome: 'uma escada de mão', passo: .4, mat: { w: 1 }, max: 4, t: .35, chuva: .02, uso: .001 },
    corda: { nome: 'uma corda fixa', passo: .25, mat: { corda: 1 }, max: 6, t: .2, chuva: .04, uso: .004 },
    rampa: { nome: 'uma rampa de terra', passo: .8, mat: {}, max: 2, t: 1, chuva: 0, uso: 0, carga: true, terra: true }
  };
  const cordaDe = (s, a) => { for (const b of [a.stock, a.cave?.stock]) for (const k in b || {}) if (b[k] >= 1 && s.econ.GOODS[k]?.props?.rope) return k; return null };
  const tem = (s, a, k) => k === 'corda' ? cordaDe(s, a) ? 1 : 0 : (a.stock[k] || 0) + (a.cave?.stock?.[k] || 0);
  // ---------- A altura mexida ----------
  function init(s) {
    if (!on(s)) return; const W = s.world, M = new Int8Array(W.cells.length); W.novo.G.mexe = (x, y) => M[W.cellAt(x, y).id]; s.terra = { M, monte: new Float32Array(W.cells.length), contido: new Float32Array(W.cells.length), pisado: new Map(), passos: [], cordas: [], serial: 0 };
    W.ladeira.passos = s.terra.passos; W.ladeira.zigue = true;
  }
  const conta = s => { let v = 0; const T = s.terra; for (let i = 0; i < T.M.length; i++) v += T.M[i] * CARGA + T.monte[i]; return v };
  function refaz(s, x, y, r = 64) { const W = s.world, L = W.ladeira, { gc, gr, GS } = W; for (let q = max(0, floor((y - r) / GS)); q <= min(gr - 1, floor((y + r) / GS)); q++) for (let p = max(0, floor((x - r) / GS)); p <= min(gc - 1, floor((x + r) / GS)); p++) L.refaz(q * gc + p, p * GS + GS / 2, q * GS + GS / 2); W.refaz(); (W.repinta ??= []).push([x - r, y - r, x + r, y + r]) }
  // Leva um degrau de terra de um lote a outro. O chão não desce abaixo do primeiro degrau nem fica mais alto que o contido.
  const alt = (s, c) => s.world.novo.degrauEm(c.x, c.y), podeTirar = (s, c) => c.arable && alt(s, c) > 1 && s.terra.M[c.id] > -3, podePor = (s, c) => c.arable && s.terra.M[c.id] < CONTIDO;
  function move(s, de, para) { const T = s.terra; if (!podeTirar(s, de) || !podePor(s, para)) return false; T.M[de.id]--; T.M[para.id]++; T.serialAltura = (T.serialAltura || 0) + 1; if (de.crop) { de.crop = null } refaz(s, de.x, de.y); refaz(s, para.x, para.y); tally(s, 'cargas', CARGA); return true }
  // ---------- Onde o caminho dói ----------
  const chave = (x, y) => floor(x / 96) + floor(y / 96) * 1000;
  function sente(s, a, x, y, dh, custo) { const Q = s.terra.pisado, w = Q.get(chave(x, y)); if (w) { w.n++; w.v += custo } else Q.set(chave(x, y), { n: 1, v: custo, em: s.frame }); const P = a.penas ??= new Map(), k = chave(x, y), p = P.get(k); if (p) { p.v += custo; p.n++; if (abs(dh) > abs(p.dh)) { p.dh = dh; p.x = x; p.y = y } } else { if (P.size > 14) { let m = null, mv = 1e9; for (const [q, z] of P) if (z.v < mv) { mv = z.v; m = q } P.delete(m) } P.set(k, { x, y, dh, v: custo, n: 1, em: s.frame }) } }
  // Uma vez por viagem: se a volta é grande e o que impede a reta é um barranco, guarda onde ele está.
  function viagem(s, a, t) { t.viu = true; const fim = t.path(1); risca(s, a, a, fim, t.dist - hypot(fim.x - a.x, fim.y - a.y)) }
  // Também pesa o lugar aonde não se vai: fruta conhecida perto de casa, do outro lado de um barranco.
  function deseja(s, a) { const M = a.mapa?.f, o = a.cave || a; if (!M?.size || typeof Visao === 'undefined') return; const L = [...M.keys()], t = s.objects.get(L[floor(s.rng() * L.length)]); if (!t || t.removed || Visao.espera(s, a, t) < 1) return; const d = hypot(t.x - o.x, t.y - o.y); if (d < 60 || d > 400) return; const sobra = s.world.reach(o, t) - d; if (sobra > 50) risca(s, a, o, t, min(400, sobra)) }
  function risca(s, a, de, fim, sobra) {
    const W = s.world, d = hypot(fim.x - de.x, fim.y - de.y); if (d < 60) return; const n = Math.ceil(d / 16), D = W.novo.degrauEm; let h = D(de.x, de.y), pior = null;
    for (let k = 1; k <= n; k++) { const x = de.x + (fim.x - de.x) * k / n, y = de.y + (fim.y - de.y) * k / n, q = D(x, y); if (W.bank(x, y) < 3) return; if (q !== h && (!pior || abs(q - h) > abs(pior.dh)) && !perto(s, x, y)) pior = { x, y, dh: q - h }; h = q } if (!pior) return;
    if (abs(pior.dh) > 1) sente(s, a, pior.x, pior.y, pior.dh, max(sobra, min(400, s.world.ladeira.extra(pior.dh)))); else if (abs(pior.dh) === 1 && sobra < 50) sente(s, a, pior.x, pior.y, pior.dh, W.ladeira.extra(1));
  }
  const perto = (s, x, y, r = 30) => { for (const p of s.terra?.passos || []) if (abs(p.x - x) < r && abs(p.y - y) < r) return p; return null };
  function every10(s) { if (!passa(s) || s.frame % 20) return; for (const a of s.agents) { const t = a.task; if (t?.phase === 'walk' && !t.viu && t.dist > 60 && t.path) viagem(s, a, t); if (t?.phase === 'walk') { const p = perto(s, a.x, a.y, 24); if (p && a.noPasso !== p) { a.noPasso = p; p.int -= TIPOS[p.tipo].uso; p.usos++; tally(s, 'usos'); if (a.adult && !a.sabePasso?.has(p.tipo) && s.rng() < .15 * (a.curiosity ?? .8)) aprende(s, a, p.tipo, false) } else if (!p) a.noPasso = null } } }
  // ---------- Saber ----------
  function aprende(s, a, tipo, ideia) { (a.sabePasso ??= new Set()).add(tipo); tally(s, ideia ? 'ideias' : 'aprendeu'); if (ideia) s.emit('tinker', a.id, a.name + ' teve a ideia de fazer ' + (tipo === 'ponte' ? 'uma ponte de corda, de tanto contornar o rio.' : TIPOS[tipo].nome + ', de tanto penar na mesma encosta.'), 1, a.x, a.y) }
  const melhorPena = a => { let b = null; for (const p of a.penas?.values() || []) if (!b || p.v > b.v) b = p; return b };
  const serve = (s, a, k, dh) => { const T = TIPOS[k]; return abs(dh) <= T.max && Object.entries(T.mat).every(([m, q]) => tem(s, a, m) >= (m === 'corda' ? 1 : q * abs(dh))) };
  function pensa(s, a) { const p = melhorPena(a); if (!p || p.v < 250) return; const L = Object.keys(TIPOS).filter(k => !a.sabePasso?.has(k) && serve(s, a, k, p.dh)); if (L.length && s.rng() < .06 * (s.cfg.innovation ?? 1) * (a.curiosity ?? .8) * min(2, p.v / 600)) aprende(s, a, L[floor(s.rng() * L.length)], true) }
  function pensaPonte(s, a) { if ((a.crossNeed || 0) > .35 && !a.sabePasso?.has('ponte') && cordaDe(s, a) && s.rng() < .06 * (s.cfg.innovation ?? 1) * (a.curiosity ?? .8)) aprende(s, a, 'ponte', true); for (const p of s.terra.cordas) if (!a.sabePasso?.has('ponte') && abs(p.x - a.x) < 90 && abs(p.y - a.y) < 90 && s.rng() < .15 * (a.curiosity ?? .8)) aprende(s, a, 'ponte', false) }
  // ---------- Escolher ----------
  function options(s, a, x) {
    if (on(s) && a.adult && a.energy > 35 && a.cave?.molhou > .3) ergueCasa(s, a, x);
    if (passa(s) && a.adult && a.energy > 30 && a.sabePasso?.has('ponte')) penduraPonte(s, a, x);
    if (!passa(s) || !a.adult || a.energy < 25 || !a.sabePasso?.size || Life.isNight(s)) return; const W = s.world;
    // Consertar a que já se usa e está gasta.
    const u = perto(s, a.x, a.y, 260); if (u && u.int < .6 && a.sabePasso.has(u.tipo)) { const T = TIPOS[u.tipo], ganho = (W.ladeira.extra(abs(u.dh)) - 16 * abs(u.dh) * (1 / T.passo - 1)) * .0031 * min(12, u.usosMin * 6) * (.3 + .4 * (a.solidarity ?? .5)); if (Object.entries(T.mat).every(([m, q]) => tem(s, a, m) >= .4 * q * abs(u.dh))) x.consider({ kind: 'abrirpassagem', site: { x: u.x, y: u.y, kind: 'spot', uid: 'passo' }, passo: u, tipo: u.tipo, t: .4 * T.t * abs(u.dh) }, ganho - x.work(.4 * T.t * abs(u.dh)) - x.travel(u)) }
    const p = melhorPena(a); if (!p || p.n < 1 || perto(s, p.x, p.y, 50)) return; const freq = o => o.n * (1 - ESQUECE) / (1 - ESQUECE ** max(3, (s.frame - o.em) / FPM)), W0 = s.terra.pisado.get(chave(p.x, p.y)), minhas = freq(p), outros = W0 ? max(0, freq(W0) - minhas) : 0, vezes = minhas + outros, site = { x: round(p.x), y: round(p.y), kind: 'spot', uid: 'passo' }; // passagens por minuto, descontando o que já se esqueceu; o chão pisado mostra quanto os outros passam ali
    for (const k of a.sabePasso) { const T = TIPOS[k]; if (!T || !serve(s, a, k, p.dh)) continue; const n = abs(p.dh), vida = min(25, .6 / (T.chuva * .5 + vezes * T.uso + .001)), poupa = p.v / p.n - 16 * n * (1 / T.passo - 1); if (poupa <= 0) continue; let custo = 0; for (const [m, q] of Object.entries(T.mat)) custo += (x.V[m === 'corda' ? cordaDe(s, a) : m] || .3) * (m === 'corda' ? 1 : q * n); const pa = max(s.econ.toolTier(a, 'pick'), s.econ.toolTier(a, 'hoe')), t = T.t * n * (T.cava || T.terra ? pa ? 1 : 1.7 : 1); if (T.terra && !cortes(s, p)) continue;
      x.consider({ kind: 'abrirpassagem', site, tipo: k, dh: p.dh, t }, .0031 * poupa * vida * (minhas + .5 * (a.solidarity ?? .5) * outros) - custo - x.work(t) - x.travel(site)) }
  }
  // ---------- Ponte de corda (MV-18, #923) ----------
  // Vence rio estreito, com uma pessoa e pouco material; balança, gasta depressa e cai se ninguém trocar a corda. A ponte de madeira continua sendo obra de muitos (works.js).
  const TROCA = .4; function penduraPonte(s, a, x) {
    const W = s.world, C = s.terra.cordas.find(p => p.int < .5 && hypot(p.x - a.x, p.y - a.y) < 300), k = cordaDe(s, a); if (!k) return; if (C) { x.consider({ kind: 'pontecorda', site: { ...W.shore(a, C), kind: 'spot', uid: 'corda' }, ponte: C, t: .3 }, (a.crossNeed || 0) * .9 + .3 * (a.solidarity ?? .5) - TROCA * (x.V[k] || .5) - x.work(.3) - x.travel(C)); return }
    if (!((a.crossNeed || 0) > .3) || tem(s, a, 'w') < 1) return; const L = W.lugarPonte(a.cave || a); if (!L || L.vao > VAOCORDA || W.travessiaPerto(L)) return; const m = W.shore(a, L); x.consider({ kind: 'pontecorda', site: { x: m.x, y: m.y, kind: 'spot', uid: 'corda' }, lugar: L, t: .7 }, a.crossNeed * 2.2 * min(1, 25 / 30) * .6 - (x.V[k] || .5) - (x.V.w || .3) - x.work(.7) - x.travel(m)); // mesma régua da ponte de madeira (works.js), descontada porque dura menos
  }
  function pendura(s, a, t) {
    const W = s.world, k = cordaDe(s, a); if (!k) { a.detail = 'Faltou corda.'; return 0 } if (t.ponte) { if (!s.terra.cordas.includes(t.ponte)) return 0; s.acc.input[k] += s.econ.use(a, k, TROCA); t.ponte.int = 1; tally(s, 'cordaTrocada'); a.detail = 'Trocou a corda da ponte.'; return 1 }
    if (tem(s, a, 'w') < 1 || W.travessiaPerto(t.lugar)) return 0; s.acc.input[k] += s.econ.use(a, k, 1); s.acc.input.w += s.econ.use(a, 'w', 1); const p = W.addBridge(t.lugar); p.corda = true; p.int = 1; p.de = a.id; s.terra.cordas.push(p); tally(s, 'fez_pontecorda'); s.emit('build', a.id, a.name + ' esticou uma ponte de corda sobre a água.', 1, p.x, p.y); a.detail = 'Fez uma ponte de corda.'; return 1;
  }
  // Casa que já alagou: erguer o chão dela com terra dos lotes vizinhos. Vale o que se espera não perder nas cheias dos próximos 25 minutos.
  function ergueCasa(s, a, x) { const W = s.world, h = a.cave, c = W.cellAt(h.x, h.y); if (!c.varzea || !podePor(s, c) || (c.sobeAgua ?? 0) + s.terra.M[c.id] > 1) return; let de = null; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const v = W.cellAt(h.x + i * 48, h.y + j * 48); if (v !== c && podeTirar(s, v) && !v.crop && (!de || alt(s, v) > alt(s, de))) de = v } if (!de) return; const falta = 2 - (c.sobeAgua ?? 0) - s.terra.M[c.id], t = .7 * (max(s.econ.toolTier(a, 'pick'), s.econ.toolTier(a, 'hoe')) ? 1 : 1.7); x.consider({ kind: 'mexerterra', site: { x: h.x, y: h.y, kind: 'spot', uid: 'aterro' }, de: de.uid, para: c.uid, t }, h.molhou * x.V.f * min(3, h.vezesMolhou * FPM * 25 / max(FPM * 5, s.frame)) / falta - x.work(t) - x.travel(h)) }
  // Rampa: corta o lote de cima e aterra o de baixo.
  function cortes(s, p) { const W = s.world; let hi = null, lo = null; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = W.cellAt(p.x + i * 40, p.y + j * 40), h = alt(s, c); if (!c.arable) continue; if (!hi || h > alt(s, hi)) hi = c; if (!lo || h < alt(s, lo)) lo = c } return hi && lo && hi !== lo && alt(s, hi) - alt(s, lo) >= 2 && podeTirar(s, hi) && podePor(s, lo) && !hi.crop && !lo.crop ? [hi, lo] : null }
  function finish(s, a, t) {
    if (t.kind === 'pontecorda') return pendura(s, a, t);
    if (t.kind === 'mexerterra') { const de = s.objects.get(t.de), para = s.objects.get(t.para); if (!de || !para || !move(s, de, para)) { a.detail = 'A terra não deu para mover.'; return 0 } tally(s, 'aterros'); if (s.terra.M[para.id] > 1) for (const k of ['s', 'w']) if (tem(s, a, k) >= 2) { s.acc.input[k] += s.econ.use(a, k, 2); s.terra.contido[para.id] = 1; tally(s, 'contidos'); break } a.detail = 'Cavou de um lado e aterrou do outro.'; return 1 }
    const T = TIPOS[t.tipo], u = t.passo, n = abs(u ? u.dh : t.dh), f = u ? .4 : 1; if (u && !s.terra.passos.includes(u) || !u && perto(s, t.site.x, t.site.y, 30)) return 0;
    for (const [m, q] of Object.entries(T.mat)) if (tem(s, a, m) < (m === 'corda' ? 1 : q * n * f)) { a.detail = 'Faltou material.'; return 0 }
    for (const [m, q] of Object.entries(T.mat)) { const k = m === 'corda' ? cordaDe(s, a) : m, v = m === 'corda' ? 1 : q * n * f; s.acc.input[k] += s.econ.use(a, k, v) }
    if (typeof Social !== 'undefined') Social.record(s, a, 'build'); if (u) { u.int = min(1, u.int + .6); tally(s, 'consertos'); a.detail = 'Consertou ' + T.nome + '.'; return 1 }
    a.penas?.delete(chave(t.site.x, t.site.y)); if (T.terra) { const C = cortes(s, t.site); if (!C || !move(s, C[0], C[1])) return 0; tally(s, 'rampa'); s.emit('build', a.id, a.name + ' cortou o alto e aterrou o baixo: agora se sobe por uma rampa.', 1, t.site.x, t.site.y); a.detail = 'Fez uma rampa.'; return 1 }
    const p = { uid: 'pas' + ++s.terra.serial, x: t.site.x, y: t.site.y, dh: t.dh, tipo: t.tipo, passo: T.passo, carga: !!T.carga, int: 1, usos: 0, usosMin: 0, antes: 0, de: a.id, em: s.frame }; s.terra.passos.push(p); refaz(s, p.x, p.y); tally(s, 'fez_' + t.tipo); s.emit('build', a.id, a.name + ' fez ' + T.nome + ' numa encosta.', 1, p.x, p.y); a.detail = 'Fez ' + T.nome + '.'; return 1;
  }
  const label = (s, a, t) => t.kind === 'pontecorda' ? [t.ponte ? 'Trocando a corda da ponte' : 'Esticando uma ponte de corda', 'build'] : t.kind === 'mexerterra' ? ['Cavando e aterrando', 'mine'] : [t.passo ? 'Consertando a passagem da encosta' : 'Fazendo ' + TIPOS[t.tipo].nome, 'build'];
  // ---------- O tempo passa ----------
  function minute(s) {
    if (!on(s)) return; const T = s.terra, W = s.world; for (const a of s.agents) if (a.penas) { for (const [k, p] of a.penas) { p.v *= ESQUECE; p.n *= ESQUECE; if (p.n < .4) a.penas.delete(k) } if (a.adult) pensa(s, a) }
    if (passa(s)) for (const a of s.agents) if (a.adult) pensaPonte(s, a);
    for (const a of s.agents) if (a.adult && passa(s) && (a.id + s.frame / FPM) % 2 === 0) deseja(s, a);
    for (const [k, w] of T.pisado) { w.n *= ESQUECE; w.v *= ESQUECE; if (w.n < .3) T.pisado.delete(k) }
    for (let i = T.passos.length - 1; i >= 0; i--) { const p = T.passos[i], c = Climate.at(s, p.x, p.y); p.usosMin = .7 * p.usosMin + .3 * (p.usos - p.antes); p.antes = p.usos; p.int -= TIPOS[p.tipo].chuva * (.15 + c.rain * (c.event === 'tempestade' ? 2 : 1) * .85); if (p.int <= 0) { T.passos.splice(i, 1); refaz(s, p.x, p.y); tally(s, 'sumiu'); s.emit('destroy', null, 'A chuva e o uso acabaram com ' + TIPOS[p.tipo].nome + '.', 0, p.x, p.y) } }
    for (let i = T.cordas.length - 1; i >= 0; i--) { const p = T.cordas[i], c = Climate.at(s, p.x, p.y); p.int -= .015 + .03 * c.rain * (c.event === 'tempestade' ? 2 : 1); if (p.int <= 0) { T.cordas.splice(i, 1); W.removeBridge(p); tally(s, 'cordaCaiu'); s.emit('destroy', null, 'Uma ponte de corda apodreceu e caiu.', 0, p.x, p.y) } }
    desce(s); s.tot.tm_passos = T.passos.length; s.tot.tm_erro = max(s.tot.tm_erro || 0, abs(conta(s)));
  }
  // Aterro alto demais e solto desce na chuva para o vizinho mais baixo: a terra não some.
  function desce(s) { const T = s.terra, W = s.world; for (let i = 0; i < T.M.length; i++) { if (T.M[i] < 2 || T.contido[i] > 0) continue; const c = W.cells[i], K = Climate.at(s, c.x, c.y); if (s.rng() > .25 * K.rain * (K.event === 'tempestade' ? 3 : 1)) continue; let b = null; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = W.cellAt(c.x + x * 48, c.y + y * 48); if (v !== c && v.arable && alt(s, v) < alt(s, c) && (!b || alt(s, v) < alt(s, b))) b = v } if (b && T.M[b.id] < 3) { T.M[i]--; T.M[b.id]++; T.serialAltura = (T.serialAltura || 0) + 1; refaz(s, c.x, c.y); refaz(s, b.x, b.y); tally(s, 'desmoronou'); if (c.crop) c.crop = null; s.emit('destroy', null, 'Um aterro sem contenção desceu com a chuva.', 0, c.x, c.y) } } }
  // ---------- Desenho ----------
  const COR = { degraus: ['#6b4a2c', '#c79a62'], pedra: ['#55525f', '#b9b5c4'], escada: ['#4a2e1c', '#b07a45'], corda: ['#7a5c34', '#e2c48a'] };
  function desenha(ctx, s, vista) { if (!passa(s) || !s.terra) return; for (const p of s.terra.passos) { if (!vista(p.x, p.y)) continue; const [e, c] = COR[p.tipo], x = round(p.x), y = round(p.y); ctx.globalAlpha = .5 + .5 * cl(p.int); if (p.tipo === 'corda') { ctx.fillStyle = e; ctx.fillRect(x, y - 13, 2, 26); ctx.fillStyle = c; for (let k = -12; k < 13; k += 4) ctx.fillRect(x, y + k, 2, 2) } else if (p.tipo === 'escada') { ctx.fillStyle = e; ctx.fillRect(x - 6, y - 14, 2, 28); ctx.fillRect(x + 5, y - 14, 2, 28); ctx.fillStyle = c; for (let k = -12; k < 13; k += 5) ctx.fillRect(x - 5, y + k, 11, 2) } else for (let k = 0; k < 5; k++) { ctx.fillStyle = e; ctx.fillRect(x - 10, y - 12 + k * 5, 20, 5); ctx.fillStyle = c; ctx.fillRect(x - 10, y - 12 + k * 5, 20, 2) } } ctx.globalAlpha = 1; for (const p of s.terra.cordas) { if (!vista(p.x, p.y)) continue; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ny, p.nx)); const m = round(p.vao); ctx.fillStyle = '#6b4a2c'; for (let k = -m; k < m; k += 5) ctx.fillRect(k, -4 + round(2 * (1 - (k / m) ** 2)), 3, 8); ctx.fillStyle = '#e2c48a'; for (let k = -m; k < m; k += 3) { const f = round(2 * (1 - (k / m) ** 2)); ctx.fillRect(k, -6 + f, 3, 1); ctx.fillRect(k, 5 + f, 3, 1) } ctx.restore() } }
  return { on, TIPOS, KINDS, init, options, finish, label, minute, every10, move, conta, perto, refaz, cortes, desenha, CARGA };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'TerraMexida', ordem: 96, mod: TerraMexida });
