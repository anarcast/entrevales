/* Ensaio da janela do fundo (RF-12, #729). Da raiz:
     node ensaios/scripts/ensaio-fundo-mostra.cjs <semente> <minutos> <0|1> [cfg em JSON]
   Com 1, a janela, os marcos e o monitor são lidos a cada minuto; com 0, nada é lido. A digital das duas tem de ser igual.
   Com 1, confere cada frase contra o estado do conselho, e no fim monta uma cena com cada situação. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), raiz = path.resolve(__dirname, '..', '..');
const [, , semente = 'rio', minutos = '6', liga = '1', extra = '{}'] = process.argv, falhas = [], ok = (c, m) => { if (!c) falhas.push(m) };
const FORA = new Set(['editor.js', 'guide.js', 'bancada.js', 'laboratorio.js', 'app.js', 'bateria.js', 'analysis.js']);
let ordem = fs.readFileSync(path.join(raiz, 'build.ps1'), 'utf8').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
const extras = fs.readdirSync(raiz).filter(f => f.endsWith('.js') && !ordem.includes(f) && !f.endsWith('-prior.js')).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1), i0 = ordem.indexOf('economy.js');
ordem = [...ordem.slice(0, i0), ...extras, ...ordem.slice(i0)].filter(f => !FORA.has(f) && fs.existsSync(path.join(raiz, f)));
const el = () => new Proxy(function () { }, { get: (t, k) => k === 'getContext' ? () => new Proxy({}, { get: () => () => ({ data: [] }) }) : k === 'style' ? {} : el(), apply: () => el(), set: () => true });
globalThis.window = globalThis; globalThis.document = { createElement: el, getElementById: el, querySelector: el, querySelectorAll: () => [], body: el(), addEventListener() { }, fonts: { ready: Promise.resolve() } };
globalThis.location ??= { protocol: 'file:', href: '', search: '', hash: '' }; globalThis.requestAnimationFrame = () => 0; if (!globalThis.localStorage) globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const M = new Function(ordem.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join(';\n') + ';\nreturn {Economy,World,FundoMostra,Conselhos,Marcos,Monitor,Relatos}')(), { FundoMostra: F, Conselhos: K } = M;
const cfg = Object.assign(M.Economy.defaults(), { seed: semente, fundoMostra: +liga }, JSON.parse(extra)), W = M.World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares);
const s = M.Economy.create(cfg, W, M.World.random(semente + 'sim')), h = { help: t => '<p>' + t + '</p>', safe: String };
let err = 0, ms = 0, ultima = '', bensVistos = 0; const adotou = {};
const limpa = t => ok(!/undefined|NaN|null|\[object/.test(t), 'valor inválido: ' + (t.match(/.{50}(undefined|NaN|null|\[object).{30}/) || [t])[0]);
function confere(m) {
  for (const f of s.world.funds.filter(f => f.built)) {
    const C = K.of(s, f), t = F.painel(s, f); if (!C) { ok(!t, 'janela sem conselho'); continue } limpa(t);
    const R = F.adotados(s, C);
    for (const k of new Set([...Object.keys(C.goodRegimes || {}), 'f', 'w'])) { // o rótulo lido é o que vale no código, fora a prova
      if (C.trial?.good === k) continue; bensVistos++; ok((R[k] || R.resto) === K.regimeFor(s, C, k), 'fundo ' + f.id + ' ' + k + ': ' + R[k] + ' e o código usa ' + K.regimeFor(s, C, k));
    }
    if (C.trial) ok(t.includes('em prova'), 'a prova não aparece'); else ok(!t.includes('em prova'), 'prova que não existe');
    for (const k in C.goodRegimes || {}) if (C.goodRegimes[k] !== (adotou[f.id + k] || 'livre')) { adotou[f.id + k] = C.goodRegimes[k]; ok(C.decisoes?.some(d => d.bem === k && d.adotado && d.regime === C.goodRegimes[k] && s.frame - d.frame <= 130), 'min ' + m + ': adoção sem registro de ' + k) }
    ultima = t;
  }
  limpa(M.Monitor.panel(s, h));
}
for (let m = 1; m <= +minutos; m++) {
  for (let i = 0; i < 120; i++) M.Economy.advance(s); err = Math.max(err, Math.abs(s.stats.error || 0));
  if (+liga) { const t0 = performance.now(); confere(m); ms += performance.now() - t0 }
}
console.log('digital', [s.agents.length, s.agents.reduce((v, a) => v + a.x + 3 * a.y, 0).toFixed(6), s.agents.reduce((v, a) => v + a.energy, 0).toFixed(6), s.pacts.length, s.frame, s.rng().toFixed(12)].join('|'), '· erro', err);
if (+liga) {
  const st = s.cons?.stats || {}; console.log('leitura', (ms / +minutos).toFixed(2), 'ms por minuto · bens conferidos', bensVistos, '· provas', st.trials || 0, 'adotadas', st.trialsAdopted || 0, '· marcos', Object.keys(s.marcos.first).filter(k => k.startsWith('regime_')).join(' ') || 'nenhum de regime');
  // Cena montada, só depois da digital. Primeiro, o código do jogo encerra uma prova que deu certo e uma que não deu.
  for (const [nome, base, deu] of [['boa', -50, true], ['ruim', 50, false]]) {
    const f = s.world.funds.filter(f => f.built && K.of(s, f)).sort((x, y) => K.of(s, y).mem.size - K.of(s, x).mem.size)[0], C = f && K.of(s, f); if (!C) break;
    const quem = [...C.mem][0]; Object.assign(C, { forced: false, goodRegimes: {}, decisoes: [], trial: { good: 'f', regime: 'fichas', current: 'livre', by: quem ?? s.agents[0].id, delegated: false, voters: 3, until: s.frame, cost: 0, baseline: { f: base, w: 0 } } });
    for (let i = 0; i < 125; i++) M.Economy.advance(s);
    const d = C.decisoes.find(d => d.bem === 'f'); console.log('prova ' + nome + ':', JSON.stringify(d), 'membros', C.mem.size);
    ok(d && d.adotado === (deu && C.mem.size >= 2) && (C.goodRegimes.f === 'fichas') === d.adotado, 'prova ' + nome + ' não foi registrada como o jogo decidiu');
    ok(F.painel(s, f).includes('3 pessoas presentes votaram') === !!d?.adotado, 'prova ' + nome + ': a janela não conta o voto');
  }
  s.cfg.relatoFundo = 1;
  const f = s.world.funds.find(f => f.built), C = f && K.of(s, f), P = C && s.agents.filter(a => !a.dead && a.adult);
  if (!C || P.length < 3) ok(false, 'não deu para montar a cena'); else {
    const [a, b, c] = P, tx = () => F.painel(s, f).replace(/<\/p>/g, '\n').replace(/<[^>]+>/g, ''), diz = (q, re) => { const t = tx(); limpa(t); ok(re.test(t), q + ': ' + re + ' não está em\n' + t); return t };
    Object.assign(C, { regime: 'livre', forced: false, goodRegimes: {}, trial: null, decisoes: [], planner: null, mem: new Set([a.id, b.id, c.id]) }); for (const x of [a, b, c]) x.relatos = new Map();
    diz('fundo novo', /ninguém a votou/); diz('sem relato', /Nenhum membro viu nem ouviu/);
    M.Relatos.remember(s, b, 'fundo:' + f.id, { f: 3 }, { author: c.id, via: c.id, hops: 1, frame: s.frame - 600 }); diz('ouvido', new RegExp(b.name + ', que ouviu de ' + c.name + ' há 5 min\\. Acha que há 3 de comida.*2 membros não sabem'));
    M.Relatos.remember(s, c, 'fundo:' + f.id, { f: 3 }, { author: a.id, via: a.id, hops: 1, frame: s.frame - 240, source: 'tabuleta:x' }); diz('lido', /leu numa tabuleta há 2 min/);
    M.Relatos.remember(s, a, 'fundo:' + f.id, { f: 3 }, { source: 'vista' }); diz('visto', /viu com os próprios olhos agora há pouco/);
    F.anota(s, C, { bem: 'f', regime: 'fichas', antes: 'livre', por: a.id, votantes: 4, adotado: true }); C.goodRegimes = { f: 'fichas' }; diz('votado', /4 pessoas presentes votaram, agora há pouco/);
    F.anota(s, C, { bem: 'w', regime: 'plano', antes: 'livre', por: a.id, delegado: true, adotado: true }); C.goodRegimes.w = 'plano'; C.planner = b.id; C.tenure = 7;
    C.trial = { good: 'g', regime: 'jfi', current: 'livre', by: a.id, until: s.frame + 300 };
    console.log('\n' + diz('misto', new RegExp(b.name + ' planeja .* há 7 min[^]*deixada para ' + a.name + '[^]*Em 3 min, quando acaba a prova[^]*' + b.name + ', que planeja[^]*em prova; antes valia')));
    const v = M.Marcos.survey(s), marca = r => M.Marcos.DEF.find(d => d.id === 'regime_' + r).test(s, v);
    ok(marca('fichas')?.includes('fundo ' + (f.id + 1) + ' (') && marca('plano') && !F.bensCom(s, C, 'jfi').length, 'marcos: a prova contou ou o bem não contou');
    const mon = M.Monitor.funds(s).find(x => x.id === f.id); ok(mon.regimes.length === 3 && mon.iad.boundary && mon.iad.choice, 'monitor não lê por bem');
    s.cfg.fundoMostra = 0; ok(F.painel(s, f) === '' && !marca('plano') && M.Monitor.funds(s).find(x => x.id === f.id).regimes.join() === 'livre', 'a chave não volta ao que era'); s.cfg.fundoMostra = 1;
    C.goodRegimes.f = 'livre'; F.anota(s, C, { bem: 'f', regime: 'livre', antes: 'fichas', por: a.id, votantes: 3, adotado: true }); diz('voltou', /voltou a ela: 3 pessoas/);
    s.cfg.relatoFundo = 0; diz('relatos desligados', /relatos estão desligados/); s.cfg.relatoFundo = 1;
    C.goodRegimes = { f: 'fichas' }; C.trial = { good: 'f', regime: 'livre', current: 'fichas', by: a.id, until: s.frame + 300 }; diz('prova de volta', /Frutas[^\n]*em prova; antes valia fichas/); C.trial = null;
    C.forced = true; C.regime = 'plano'; diz('fixado', /Não será revista/);
  }
}
if (falhas.length) { console.error('FALHAS (' + falhas.length + '):\n  ' + falhas.slice(0, 10).join('\n  ')); process.exit(1) } console.log('tudo certo');
