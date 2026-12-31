'use strict';
// TC-18 (#802): faixa, alarme e olhada, em cenas montadas. Uso: node ensaios/scripts/ensaio-faixa.cjs [semente]
const vm = require('node:vm'), assert = require('node:assert'), { engineSource } = require('../../deploy/engine-source');
const g = { console, Math, Map, Set, Date, Uint8Array, Float32Array, Float64Array, Int32Array, ArrayBuffer, Blob, URL, TextEncoder, TextDecoder, structuredClone };
vm.createContext(g); vm.runInContext(engineSource() + '\n;globalThis.e={World,Economy,Faixa,Social,Oficios,Tecnicas,Relatos,Lang};', g);
const { World, Economy: E, Faixa: X, Social, Tecnicas: T, Relatos } = g.e, seed = process.argv[2] || 'serra', FPM = 120;
function cena(x = {}) {
  const cfg = { ...E.defaults(), seed, population: 24, previdencia: 0, councils: 0, ...x }, W = World.make(cfg), s = E.create(cfg, W, World.random(seed + 'sim'));
  const L = s.agents.filter(a => a.adult && !a.pregnant).slice(0, 6), f = W.addFund(L[0].cave.x + 60, L[0].cave.y + 20); g.e.Oficios.initFund(s, f); f.built = true; f.level = 2; Social.founded?.(s, f); f.quota = { cap: 1, min: 0 };
  for (const b of s.agents) { b.fund = null; b.group = -1 } for (const b of L) { b.fund = f.id; b.x = f.x; b.y = f.y; b.energy = 90; b.solidarity = .8; for (const c of L) if (c !== b) b.ties.set(c.id, .5) } return { s, f, L };
}
const sabe = (s, a, id) => T.aprende(s, a, id, 'ensino', { grau: 2, porque: true }), some = a => { a.x += 900 }, volta = (a, f) => { a.x = f.x; a.y = f.y };
// O fundo é mexido à mão só nestas cenas, sem rodar a partida; por isso o livro de estoque não entra aqui (ver a cena 6).
function anda(s, f, q, m = 1) { for (let i = 0; i < m; i++) { for (const k of E.FOOD) f.stock[k] = 0; f.stock.g = q; s.frame += FPM; X.minute(s) } }
function riscada(x) { const c = cena(x), { s, f, L } = c; sabe(s, L[0], 'avisar-o-que-foge'); for (let i = 0; i < 12; i++) anda(s, f, 10 + (i % 3)); X.finish(s, L[0], { kind: 'riscarFaixa', site: f, t: .2 }); return c }
// 1. Sem técnica não há faixa nem sorteio; com ela, dentro do costume, silêncio.
{ const { s, f, L } = cena(); let n = 0; const r = s.rng; s.rng = () => (n++, r()); for (let i = 0; i < 12; i++) anda(s, f, 10); anda(s, f, 0, 3); assert(!f.faixa && !s.faixaAvisos && n === 0 && !L[0].fxViu); }
{ const { s, f } = riscada(); assert(f.faixa.lo >= 10 && f.faixa.hi <= 12); anda(s, f, 11, 8); assert(!s.tot.fx_aviso, 'silêncio no costume'); anda(s, f, 5); assert(!s.tot.fx_aviso, 'uma olhada só não avisa'); anda(s, f, 11); anda(s, f, 5); assert(!s.tot.fx_aviso); anda(s, f, 5); assert.equal(s.tot.fx_aviso, 1) }
// Quem passou por lá e viu o fundo vazio também conta, mesmo já longe na hora de conferir.
{ const { s, f, L } = riscada(); for (const a of L) some(a); for (let i = 0; i < 2; i++) { for (const k of E.FOOD) f.stock[k] = 0; volta(L[1], f); Relatos.observe(s, L[1], f, true); some(L[1]); s.frame += 100; X.minute(s); s.frame += 20 } anda(s, f, 0); volta(L[1], f); Relatos.observe(s, L[1], f, true); some(L[1]); X.minute(s); const n = X.aberto(s, f); assert(n && n.q === 0, 'viu vazio ao passar'); X.minute(s); assert(X.aberto(s, f) === n, 'vazio não é costume') }
// 2. Prazo que sobe sozinho; o que se resolve no prazo não sobe.
{ const { s, f } = riscada(); f.faixa.prazo = 2; anda(s, f, 5, 2); const n = X.aberto(s, f); assert.equal(n.nivel, 0); anda(s, f, 11); assert.equal(X.aberto(s, f), undefined); anda(s, f, 5, 7); assert.equal(X.aberto(s, f).nivel, 2); assert(s.tot.fx_votoEntrar >= 1) }
// 3. Dor vai direto a todos; e alguém a segura quando foi quem esvaziou o fundo. Descoberto, perde confiança.
{ const { s, f, L } = riscada(); const [a, b, ...R] = L; for (const c of [b, ...R]) some(c); a.solidarity = .1; a.energy = 90; anda(s, f, 11); s.frame += 60; Social.take(s, a, f, 'g', 9); f.attacks = 2; anda(s, f, 0); Social.take(s, a, f, 'g', 1); anda(s, f, 0);
  const n = s.faixaAvisos.lista.at(-1); assert.equal(n.tipo, 'dor'); assert.equal(n.nivel, 2); assert(n.segurou, 'segurou'); X.meet(s, a, b); assert(!n.sabem.has(b.id), 'não contou'); const antes = b.rep.get(a.id)?.b || 0; volta(b, f); anda(s, f, 0); assert(n.sabem.has(b.id) && (b.rep.get(a.id)?.b || 0) > antes, 'descobriu no lugar'); const c = R.find(c => g.e.Lang.intel(b, c) >= .35); if (c) { X.meet(s, b, c); assert(n.sabem.has(c.id), 'quem sabe reconta') } }
// 4. Alarme à toa faz correr menos; alarme certo mantém.
{ const corre = {}; for (const toa of [0, 1]) { const { s, f, L } = riscada(), b = L[1]; let foi = 0; for (let i = 0; i < 60; i++) { volta(b, f); some(b); anda(s, f, 5, 2); const n = X.aberto(s, f); b.fxOuviu = null; X.ouve(s, n, L[0], b); if (b.fxOuviu) foi++; if (!toa) n.entrou = 1; volta(b, f); anda(s, f, toa ? 11 : 5); anda(s, f, 11) } corre[toa ? 'atoa' : 'certo'] = foi } console.log('correu em 60 avisos:', JSON.stringify(corre)); assert.equal(corre.certo, 60); assert(corre.atoa < 30) }
// 5. A regra de entrar: só votada, com fim; limita quem tira muito e garante quem estava barrado.
{ const { s, f, L } = riscada(); f.entrar = { passou: false, rever: 1e9 }; anda(s, f, 5, 9); assert(!f.entrada, 'sem a regra ninguém entra'); f.entrar = { passou: true, falta: 2, dura: 3, rever: 1e9 }; anda(s, f, 6); assert(f.entrada); const k = Social.allow(s, L[1], f, 'g'); assert(Math.abs(k - 1) < 1e-9, 'parte igual ' + k); f.quota = { cap: 1, min: .9 }; assert(Math.abs(Social.allow(s, L[2], f, 'g') - 1) < 1e-9, 'barrado recebe'); anda(s, f, 6, 3); assert(!f.entrada, 'tem fim') }
// 6. Olhada: rara e sorteada.
{ const { s, f, L } = riscada(); for (const a of L) sabe(s, a, 'olhar-sem-aviso'); let q = 0; const quem = new Set(); for (let i = 0; i < 200; i++) { for (const a of L) sabe(s, a, 'olhar-sem-aviso'); anda(s, f, 11); for (const a of L) if (a.fxOlhar) { q++; quem.add(a.id); X.finish(s, a, { kind: 'olhadaFundo', site: f, t: .2 }) } } console.log('olhadas em 200 min:', q, 'por', quem.size); assert(q > 4 && q < 40 && quem.size > 2) }
// 7. Conta isolada, com os números de 57.3: dez lugares, quem cuida acode um por dia. As regras são as do módulo (costume e fora).
{ const conta = modo => { const r = World.random(seed + 'conta'); let avisos = 0, dias = 0, casos = 0, vez = 0; const P = Array.from({ length: 10 }, () => ({ h: Array.from({ length: 24 }, (_, i) => ({ t: i * FPM, q: 10 * (1 + .1 * (r() + r() - 1)) })), cai: 0, f: 0 })); for (const p of P) p.F = X.costume(p.h);
    for (let d = 0; d < 400; d++) { const fila = []; for (const p of P) { if (!p.cai && r() < .008) { p.cai = 1; casos++ } const q = (p.cai ? 5 : 10) * (1 + .1 * (r() + r() - 1)); if (p.cai) dias++; if (modo === 'tudo') avisos++; else { p.f = X.fora(p.F, q) === 'falta' ? p.f + 1 : 0; if (p.f >= 2) { avisos++; fila.push(p) } } }
      const v = modo === 'tudo' ? P[vez++ % 10] : fila[0]; if (v) v.cai = v.f = 0 } return { avisosPorDia: +(avisos / 400).toFixed(2), diasAteAcudir: +(dias / casos).toFixed(1) } };
  const a = conta('tudo'), b = conta('faixa'); console.log('conta diária', JSON.stringify(a), 'faixa', JSON.stringify(b)); assert(b.avisosPorDia < a.avisosPorDia && b.diasAteAcudir < a.diasAteAcudir) }
// 8. Partida de verdade, partindo de um fundo com comida e faixa riscada, com a chave ligada e desligada. Só relata; exige que o livro de estoque feche.
for (const faixa of [1, 0]) { const { s, f, L } = cena({ faixa }); let err = 0, vazio = 0; for (const a of L) sabe(s, a, 'avisar-o-que-foge'); s.econ.produce(s, L[0], 'g', 20); L[0].stock.g -= 20; f.stock.g += 20; Social.put(s, L[0], f, 'g', 20); f.faixa = { lo: 8, hi: 20, prazo: 2, por: L[0].id, desde: 0, idas: 9, fora: null };
  for (let i = 1; i <= 1440; i++) { E.advance(s); if (i % 120 === 0) { err = Math.max(err, Math.abs(s.stats.error || 0)); if (s.econ.foodOf(f.stock) < .3) vazio++ } } console.log('12 min, faixa', faixa, JSON.stringify(X.summary(s)), 'minutos vazio', vazio, 'vivos', s.agents.filter(a => !a.dead).length, 'erro', err.toExponential(1)); assert(err < 1e-8) }
console.log('ok', seed);
