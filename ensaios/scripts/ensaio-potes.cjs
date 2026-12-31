/* Ensaio da ficha dos potes (OR-1, #717). Da raiz:
     node ensaios/scripts/ensaio-potes.cjs                          confere a linguagem, as nove recusas, a conta e as treze fichas (sem partida)
     node ensaios/scripts/ensaio-potes.cjs <semente> <minutos> <0|1> [cfg em JSON]
   Com 1, a ficha é lida a cada minuto e as telas são montadas; com 0, ninguém lê. A digital das duas tem de ser igual.
   Com 1, no fim, compara a ficha do fundo com o que Social.allow deixa tirar, nos quatro regimes. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), raiz = path.resolve(__dirname, '..', '..');
const [, , semente, minutos = '6', liga = '1', extra = '{}'] = process.argv, falhas = [], ok = (c, m) => { if (!c) falhas.push(m) };
const RUIM = /undefined|NaN|null|\[object|_|\b(vez|ambos|depois|jfi)\(/;
if (!semente) {
  const P = Function(fs.readFileSync(path.join(raiz, 'potes.js'), 'utf8') + ';return Potes')();
  ok(P.TREZE.length === 13, 'são ' + P.TREZE.length + ' potes');
  let sd = 7; const rnd = () => (sd = sd * 48271 % 2147483647) / 2147483647;
  const cena = () => ({ S: rnd() * 12, P: Array.from({ length: 8 }, (_, i) => Object.fromEntries([['pote', i % 3], ['membro', rnd() < .8], ...['quer', 'falta', 'saldo', 'papel', 'espera', 'quota', 'oferta', 'uso', 'sobra', 'tirou', 'trato', 'promessa', 'dano'].map(k => [k, rnd() * 4])])), cx: { sorte: Array.from({ length: 8 }, rnd), fome: rnd() < .5, bem: ['f', 'g', 'w'][Math.floor(rnd() * 3)] } });
  const confere = (nome, e) => {
    ok(P.texto(P.ler(P.texto(e))) === P.texto(e), nome + ': o texto não volta igual');
    for (let k = 0; k < 300; k++) { const { S, P: G, cx } = cena(), g = P.conta(e, S, G, cx), t = g.reduce((v, x) => v + x, 0); ok(g.every(x => x >= -1e-9 && Number.isFinite(x)) && t <= S + 1e-6, nome + ': saiu ' + t + ' de ' + S) }
  };
  for (const X of P.TREZE) {
    const r = P.ficha(X.base), F = P.frases(r); confere(X.nome, r.sai); confere(X.nome + ' (dever)', r.deve);
    const { E, W } = P.recusas(r); ok(!E.length, X.nome + ': ' + E); ok(F.length === 10 && F.every(([a, b]) => a && b.length > 4 && !RUIM.test(b)), X.nome + ': frase ruim ' + JSON.stringify(F));
    console.log('\n' + X.nome + (W.length ? '  ⚠ ' + W.join('; ') : '')); for (const [a, b] of F.slice(0, 4)) console.log('   ' + a + ': ' + b);
  }
  for (const t of ['se(fome, precisar, pagar)', 'bens(f:pertencer, g:contribuir{vence,acaba}, resto:20% vez[quem chega])', 'peso(70 precisar, 30 contribuir)', 'dentro(precisar, pagar)', 'potes(vez, precisar)', 'escolhe(parte, pagar)', 'depois(20% finalidade[semente], pertencer/sorteio)']) { confere(t, P.ler(t)); ok(!RUIM.test(P.diz(P.ler(t))), t + ': ' + P.diz(P.ler(t))) }
  for (const t of ['nada', 'depois(precisar)', 'precisar/metade', 'precisar{voa}', 'se(chuva, precisar, pagar)', 'precisar)']) { let e = 0; try { P.ler(t) } catch { e = 1 } ok(e, 'aceitou texto errado: ' + t) }
  // As nove recusas de §4.4: uma ficha boa em que se muda o mínimo.
  const boa = { entra: 'dar', sai: 'contribuir', acerta: 'trato', faz: 'todos', aplica: 'todos', guarda: 'todos', prova: 'registro', fora: 'fechado', deve: 'combinou', mira: 'hoje', responde: 'pessoa', dentro: 'mora', sair: 'nada' };
  ok(!P.recusas(P.ficha(boa)).E.length, 'a ficha boa foi recusada');
  const NOVE = [{ entra: 'depositar', sai: 'precisar' }, { sai: 'pagar', acerta: 'olhar' }, { acerta: 'ordem', aplica: 'costume' }, { entra: 'tomado' }, { guarda: 'sagrado', sai: 'parte' }, { fora: 'conta', prova: 'memoria' }, { deve: 'recebeu', prova: 'vista' }, { sair: 'preso' }, { sair: 'parte' }];
  const ditas = NOVE.map((m, i) => { const E = P.recusas(P.ficha({ ...boa, ...m })).E; ok(E.length === 1, 'recusa ' + (i + 1) + ' deu ' + E.length + ': ' + E); return E[0] });
  ok(new Set(ditas).size === 9, 'recusas repetidas');
  console.log('\nnove recusas:\n  ' + ditas.join('\n  '));
} else {
  const FORA = new Set(['editor.js', 'guide.js', 'bancada.js', 'laboratorio.js', 'app.js', 'bateria.js', 'analysis.js']);
  let ordem = fs.readFileSync(path.join(raiz, 'build.ps1'), 'utf8').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
  const extras = fs.readdirSync(raiz).filter(f => f.endsWith('.js') && !ordem.includes(f) && !f.endsWith('-prior.js')).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1), i0 = ordem.indexOf('economy.js');
  ordem = [...ordem.slice(0, i0), ...extras, ...ordem.slice(i0)].filter(f => !FORA.has(f) && fs.existsSync(path.join(raiz, f)));
  const el = () => new Proxy(function () { }, { get: (t, k) => k === 'getContext' ? () => new Proxy({}, { get: () => () => ({ data: [] }) }) : k === 'style' ? {} : el(), apply: () => el(), set: () => true });
  globalThis.window = globalThis; globalThis.document = { createElement: el, getElementById: el, querySelector: el, querySelectorAll: () => [], body: el(), addEventListener() { }, fonts: { ready: Promise.resolve() } };
  globalThis.location ??= { protocol: 'file:', href: '', search: '', hash: '' }; globalThis.requestAnimationFrame = () => 0; if (!globalThis.localStorage) globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
  const M = new Function(ordem.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join(';\n') + ';\nreturn {Economy,World,Potes,Social,Conselhos}')(), { Potes } = M;
  const cfg = Object.assign(M.Economy.defaults(), { seed: semente, fichaPote: +liga }, JSON.parse(extra)), W = M.World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares);
  const s = M.Economy.create(cfg, W, M.World.random(semente + 'sim')), visto = {}, fracos = {}, exemplos = {}; let err = 0, ms = 0;
  const h = { help: t => '<p>' + t + '</p>', safe: String };
  for (let m = 1; m <= +minutos; m++) {
    for (let i = 0; i < 120; i++) M.Economy.advance(s); err = Math.max(err, Math.abs(s.stats.error || 0));
    if (!+liga) continue;
    const t0 = performance.now(), L = Potes.todos(s), tela = Potes.analise(s, h) + s.world.funds.filter(f => f.built).map(f => Potes.noFundo(s, f)).join(''); ms += performance.now() - t0;
    ok(!/undefined|NaN|\[object/.test(tela), 'tela com valor inválido no minuto ' + m);
    for (const x of L) { visto[x.id] = (visto[x.id] || 0) + 1; ok(Potes.texto(Potes.ler(Potes.texto(x.regra.sai))) === Potes.texto(x.regra.sai), 'não volta: ' + Potes.texto(x.regra.sai)); (exemplos[x.id] ??= new Set()).add(Potes.texto(x.regra.sai)); const { E, W } = Potes.recusas(x.regra); for (const e of [...x.regra.avisos || [], ...E, ...W]) fracos[x.id + ': ' + e] = (fracos[x.id + ': ' + e] || 0) + 1 }
  }
  console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), '· erro', err);
  if (+liga) {
    console.log('leitura', (ms / +minutos).toFixed(2), 'ms por minuto de jogo'); console.log('potes·minuto', JSON.stringify(visto)); for (const k in exemplos) console.log(' ', k, '→', [...exemplos[k]].slice(0, 4).join('  |  ')); console.log('pontos fracos', fracos);
    // A ficha do fundo contra o código: quem é de fora tira pela cota, e o de dentro, pelo regime.
    let provas = 0, foraMais = 0; for (const f of s.world.funds.filter(f => f.built)) for (const reg of ['livre', 'fichas', 'plano', 'jfi']) for (const escrita of [0, 1]) {
      const C = M.Conselhos.of(s, f); if (!C) continue; const velho = { regime: C.regime, goodRegimes: C.goodRegimes, trial: C.trial, writtenPlan: C.writtenPlan, writtenJfi: C.writtenJfi }, ce = s.cfg.conselhosEscrita;
      Object.assign(C, { regime: reg, goodRegimes: {}, trial: null, writtenPlan: null, writtenJfi: null }); s.cfg.conselhosEscrita = escrita;
      const rg = Potes.doFundo(s, f).find(x => x.id === 'fundo').regra, vale = rg.sai.op === 'dentro';
      ok(vale === (reg !== 'livre' && (!escrita || reg === 'fichas' && [...s.knowledge?.records || []].some(r => r.kind === 'councilToken' && r.fund === C.id && !r.cancelled))), f.id + ' ' + reg + ' escrita ' + escrita + ': a ficha diz ' + vale);
      for (const a of s.agents.filter(a => !a.dead && a.adult)) for (const k of ['f', 'w']) {
        const c = M.Conselhos.allow(s, a, f, k), dentro = C.mem.has(a.id); provas++;
        ok((c != null) === (vale && dentro), f.id + ' ' + reg + ' ' + a.name + ': allow ' + c + ', a ficha diz ' + (vale && dentro)); if (vale && !dentro) foraMais++;
      }
      Object.assign(C, velho); s.cfg.conselhosEscrita = ce;
    }
    // Cena montada, só depois da digital: põe na partida o que cada módulo grava, para os treze aparecerem de uma vez.
    const G = s.groups.find(g => !g.dead && g.members.length > 3), [a, b, c] = s.agents.filter(x => !x.dead && x.adult), f = s.world.funds.find(x => x.built), l = s.lands.find(x => !x.dead);
    if (G && f && l) {
      f.group = G.id; G.leader = a.id; G.chiefly = { tomado: 1, devolvido: 0, ciclos: 1 }; (s.prev ??= {})['f' + f.id] = { key: 'f' + f.id, nome: 'Quem usa o fundo', normas: { acesso: 'contributivo', contribuir: true }, regras: {} };
      (f.contas ??= new Map()).set(a.id, { in: 1, out: 0, balance: 0, ration: .5 }); s.tokens.push({ id: -1, issuer: a.id, holder: a.id, value: 1, dead: false, authority: { type: 'fund', id: f.id } });
      const st = (id, r, origin) => ({ id, origin, name: 'Estado de ' + r.name, ruler: r.id, groups: new Set(), region: null, tax: .1, legit: .5, asym: 0, enforcers: [], seat: { x: r.x, y: r.y }, born: s.frame });
      s.est.states.push(st(901, a, 'bandido'), st(902, b, 'escribas')); (s.est.tributos ??= []).push({ from: 901, to: 902, rulerFrom: a.id, rulerTo: b.id, paid: 1 }); s.prev.e901 = { key: 'e901', nome: 'Estado de ' + a.name, normas: { pensao: true }, regras: {} };
      (s.reservas ??= []).push({ g: 2, dep: new Map([[a.id, 1], [b.id, 1]]), draw: new Map() }); s.works.push({ type: 'praca', x: a.x, y: a.y, prog: {}, patron: { id: c.id, until: s.frame + 999 } });
      s.armies.list.push({ id: 901, g: G.id, men: new Set([b.id]), cmd: a.id, phase: 'muster', loot: 3, lost: 1, patio: f.id }); l.quinhao ??= { casas: new Set(), cells: new Map(), crowd: 1 }; (s.consig ??= { list: [], serial: 0 }).list.push({ P: a.id, K: b.id, H: 0, g: 'w', q: 1, sold: 0, done: false });
      const L = Potes.todos(s), tem = new Set(L.map(x => x.id)); ok(tem.size === 13, 'na cena faltou: ' + Potes.TREZE.filter(P => !tem.has(P.id)).map(P => P.nome));
      for (const x of L) for (const [q, t] of Potes.frases(x.regra)) ok(!RUIM.test(t), x.nome + ' · ' + q + ': ' + t);
      const E = L.map(x => [x.nome, ...Potes.recusas(x.regra).E]).filter(x => x.length > 1); console.log('cena: ' + tem.size + ' potes; o jogo foge da gramática em', E.length ? E : 'nenhum');
      const tela = Potes.analise(s, h) + Potes.noFundo(s, f); ok(!/undefined|NaN|\[object/.test(tela), 'cena: tela com valor inválido'); s.cfg.fichaPote = 0; ok(Potes.analise(s, h) + Potes.noFundo(s, f) === '', 'a chave não desliga a tela');
    } else ok(false, 'não deu para montar a cena');
    console.log('comparações com o código', provas, '· de fora com regime em vigor', foraMais);
  }
}
if (falhas.length) { console.error('FALHAS (' + falhas.length + '):\n  ' + falhas.slice(0, 15).join('\n  ')); process.exit(1) } console.log('tudo certo');
