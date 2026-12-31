/* Ensaio do mapa do fundo (RF-22, #739). Da raiz:  node ensaios/scripts/ensaio-mapa-fundo.cjs <semente> <minutos> <0|1> [cfg em JSON]
   Com 0, a digital tem de ser a de antes da peça. Com 1: partida livre com contadores e, no fim, cenas montadas de contar, esconder, ir e perder a viagem. */
'use strict';
const vm = require('node:vm'), path = require('node:path'), raiz = path.join(__dirname, '..', '..'), [, , semente = 'rio', minutos = '6', liga = '1', extra = '{}'] = process.argv;
const F = require(path.join(raiz, 'deploy', 'engine-source')).engineSource(), M = vm.runInThisContext('(function(){' + F + '\n;return {World,Economy,Conselhos,Social,MapaFundo:typeof MapaFundo!=="undefined"?MapaFundo:null}})()'), { World, Economy: E, MapaFundo: P, Conselhos: K } = M;
const cfg = { ...E.defaults(), seed: semente, mapaFundo: +liga, ...JSON.parse(extra) }, W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares || cfg.population);
const s = E.create(cfg, W, World.random(semente + 'sim')), falhas = [], ok = (c, m) => { if (!c) falhas.push(m) }; let err = 0; const t0 = Date.now(), tarefas = {};
const roda = n => { for (let f = 1; f <= n; f++) { E.advance(s); if (s.frame % 120 === 0) err = Math.max(err, Math.abs(s.stats.error || 0)) } };
roda(+minutos * 120);
console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), '· erro', err, '·', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
if (!+liga) ok(!P || !s.agents.some(a => a.vistos || a.mapaSabe || a.planOrder?.lugar), 'desligado e mesmo assim anotou'); else {
  console.log(JSON.stringify(P.summary(s)), 'idade média das idas certas e perdidas', ((s.tot.mapaIdadeCerta || 0) / (s.tot.mapaIdaCerta || 1)).toFixed(1), ((s.tot.mapaIdadePerdida || 0) / (s.tot.mapaIdaPerdida || 1)).toFixed(1));
  for (const f of s.world.funds) if (f.built) { const h = P.noFundo(s, f); if (h) console.log(' ', f.id, h.replace(/<[^>]+>/g, '')); ok(!/undefined|NaN|\[o/.test(h), 'texto quebrado: ' + h) }
  for (const a of s.agents) for (const r of a.vistos?.values() || []) ok(r.f <= s.frame && r.autor != null && (r.h > 0) === (r.via !== a.id), 'registro sem data, autor ou caminho');
  // Cenas: quem planeja e dois membros, longe de todos.
  const f = s.world.funds.filter(f => f.built && K.of(s, f)).sort((x, y) => K.of(s, y).mem.size - K.of(s, x).mem.size)[0], C = f && K.of(s, f), L = C ? [...C.mem].map(i => s.all[i]).filter(a => a && !a.dead && a.adult && a.fund === f.id) : [];
  if (L.length < 3) ok(false, 'sem fundo com três adultos para a cena'); else {
    const [p, a, b] = L; C.planner = p.id; for (const x of [p, a, b]) { x.vistos = new Map(); x.mapaEsc = null; x.grudge.clear?.(); for (const y of [p, a, b]) x.rep.delete(y.id); x.solidarity = .8; x.infoFontes = null } for (const [x, y] of [[p, a], [p, b], [a, p], [b, p]]) M.Social.tie(x, y, .6);
    const t = s.tot, B = 77, rec = (q, quem = []) => ({ b: B, f: s.frame, autor: a.id, via: a.id, h: 0, R: { f: { q, x: f.x + 300, y: f.y } }, quem });
    for (const x of [a, b]) for (const k of ['lang', 'langs', 'idiolect']) if (p[k] !== undefined) x[k] = p[k];
    a.vistos.set(B, rec(2)); P.conta(s, a, p); const r = p.vistos.get(B); ok(r && r.autor === a.id && r.via === a.id && r.h === 1, 'contado não chegou com autor'); b.grudge.set(a.id, 2); a.grudge.set(b.id, 2); P.conta(s, a, b); ok(!b.vistos.has(B), 'contou o achado a quem lhe guarda mágoa'); a.grudge.clear(); b.grudge.clear(); a.mapaEsc = null;
    const g = P.lugar(s, C, b, 'f'); ok(g && g.b === B && g.autor === a.id, 'a ordem não levou o lugar'); r.f -= 60 * 120; ok(!P.lugar(s, C, b, 'f'), 'notícia de uma hora ainda manda gente'); r.f += 60 * 120;
    // Esconder: egoísta com achado bom cala; achado fraco ele conta; o vizinho que o viu lá entrega.
    p.vistos.clear(); a.solidarity = .1; const e0 = t.mapaEscondeu || 0; P.conta(s, a, p); ok(!p.vistos.size && t.mapaEscondeu === e0 + 1, 'egoísta contou o achado'); const d0 = t.mapaEscondidoDescoberto || 0;
    b.vistos.set(B, { ...rec(2, [a.id]), autor: b.id, via: b.id }); P.conta(s, b, p); ok(p.vistos.has(B) && t.mapaEscondidoDescoberto === d0 + 1, 'esconder não foi descoberto'); a.vistos.set(78, { ...rec(1), b: 78 }); P.conta(s, a, p); ok(p.vistos.has(78), 'achado fraco também foi escondido');
    // Viagem: a um lugar com árvore de fruta e a um esgotado.
    const arv = s.world.trees.find(o => o.type === 'fruit' && o.stock >= 1 && !o.removed), l = { b: P.bloco(s, arv.x, arv.y), r: 'f', x: arv.x, y: arv.y, q: 2, f: s.frame - 600, autor: a.id, via: a.id, v: 1 }; const x0 = [b.x, b.y]; b.x = arv.x + 5; b.y = arv.y + 5; b.mapaFe = null;
    ok(P.finish(s, b, { kind: 'idaMapa', site: l, lugar: l }) === 1 && b.mapaIda?.r === 'f' && P.peso(s, b, { kind: 'gather', site: arv, r: 'f' }) > 0, 'ida certa não rendeu'); const guarda = s.world.trees.map(o => o.stock); for (const o of s.world.trees) if (Math.hypot(o.x - b.x, o.y - b.y) < 300) o.stock = 0; s.mapaFontes = null; b.mapaIda = null;
    ok(P.finish(s, b, { kind: 'idaMapa', site: l, lugar: l }) === 0 && !b.vistos.get(l.b).R.f && b.mapaFe.ruim > 0, 'lugar esgotado não virou viagem perdida'); p.vistos.set(l.b, { b: l.b, f: s.frame - 240, autor: a.id, via: a.id, h: 1, R: { f: { q: 2, x: arv.x, y: arv.y } }, quem: [] });
    P.conta(s, b, p); ok(!p.vistos.get(l.b).R.f, 'a notícia do vazio não voltou'); ok(P.lugar(s, C, b, 'f')?.b !== l.b, 'mandou de novo ao lugar vazio'); ok([...(p.infoFontes?.values() || [])].some(m => m.bad > 0), 'quem deu a notícia velha não perdeu crédito'); s.world.trees.forEach((o, i) => o.stock = guarda[i]); s.mapaFontes = null; [b.x, b.y] = x0;
  } ok(err < 1e-8, 'estoque: ' + err);
}
if (falhas.length) { console.error('FALHAS (' + falhas.length + '):\n  ' + [...new Set(falhas)].slice(0, 10).join('\n  ')); process.exit(1) } console.log('tudo certo');
