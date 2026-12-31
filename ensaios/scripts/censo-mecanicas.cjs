/* Censo de mecanismos: UMA partida mede o funil de todas as ações, pactos, marcos, contadores e obras ao mesmo tempo.
   Só observa (usa as sondas s.probe e s.probePact que o motor já tem); não muda decisões nem consome s.rng.
   Uso, da raiz: node ensaios/scripts/censo-mecanicas.cjs <semente> <minutos> <saida.json> [rótulo] [cfgJSON] [opçõesJSON]
     cfgJSON     sobrepõe Economy.defaults(), ex.: {"opportunityCost":0}
     opçõesJSON  {"dotar":{"f":5}, "choques":[{"em":5,"fn":"seca"}], "preparar":"(s,ctx)=>{...}", "parar":"s=>...",
                  "trocas":[["trecho atual","trecho novo"]]}  (trocas valem só em memória; cada trecho tem de aparecer 1 vez)
                  "extra":true liga a sonda-extra.cjs (só lê); "sombra":true confere os atalhos de desempenho (#183);
                  "ficha":{...} é copiada para o cabeçalho (id, bloco, issues, commit)
   Um processo = uma partida; para paralelizar, abra vários processos (cada um usa cerca de 300 a 500 MB).
   Funil gravado por tipo de ação: n = vezes avaliada, max = maior valor, perto = vezes a menos de .5 da melhor até ali, pertoFinal = a até .5 da melhor final,
   ini = tarefas iniciadas, fim/fim0 = concluídas / concluídas sem ganho (s.tot.fin_* e fin0_*). */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const raiz = path.resolve(__dirname, '..', '..');
const [, , semente = 'rio', minStr = '30', saida, rotulo = 'base', cfgTxt = '{}', opTxt = '{}'] = process.argv;
const minutos = +minStr, over = JSON.parse(cfgTxt), op = JSON.parse(opTxt);

// Mesma ordem de carga do build.ps1: $order e, antes do economy.js, todo .js da raiz que não está nela.
const FORA = new Set(['editor.js', 'guide.js', 'bancada.js', 'laboratorio.js', 'app.js', 'bateria.js', 'analysis.js']);
let ordem = fs.readFileSync(path.join(raiz, 'build.ps1'), 'utf8').split('$order =')[1].split(/\r?\n/)[0].match(/[\w-]+\.js/g);
const extras = fs.readdirSync(raiz).filter(f => f.endsWith('.js') && !ordem.includes(f) && !f.endsWith('-prior.js')).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1);
const i0 = ordem.indexOf('economy.js');
ordem = [...ordem.slice(0, i0), ...extras, ...ordem.slice(i0)].filter(f => !FORA.has(f) && fs.existsSync(path.join(raiz, f)));
const el = () => new Proxy(function () { }, { get: (t, k) => k === 'getContext' ? () => new Proxy({}, { get: () => () => ({ data: [] }) }) : k === 'style' ? {} : el(), apply: () => el(), set: () => true });
globalThis.window = globalThis;
globalThis.document = { createElement: el, getElementById: el, querySelector: el, querySelectorAll: () => [], body: el(), addEventListener() { }, fonts: { ready: Promise.resolve() } };
globalThis.location ??= { protocol: 'file:', href: '', search: '', hash: '' };
globalThis.requestAnimationFrame = () => 0;
if (!globalThis.localStorage) globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
let fonte = ordem.map(f => '/* ' + f + ' */\n' + fs.readFileSync(path.join(raiz, f), 'utf8')).join(';\n');
const sonda = op.extra ? require('./sonda-extra.cjs') : null;
for (const [de, para] of [...(op.trocas || []), ...(sonda ? sonda.TROCAS : []), ...(sonda && op.sombra ? sonda.SOMBRA : [])]) {
  const n = fonte.split(de).length - 1;
  if (n !== 1) throw new Error('trecho a trocar aparece ' + n + ' vezes: ' + de.slice(0, 80));
  fonte = fonte.replace(de, () => para);
}
// Motor: os módulos do jogo, para uso em "preparar", "choques" e "parar" (ex.: Motor.Technic.learn).
const modulos = [...new Set([...fonte.matchAll(/^const ([A-Z]\w*) *= *\(/gm)].map(m => m[1]))];
const Motor = globalThis.Motor = new Function(fonte + ';\nreturn {' + modulos.join(',') + '}')();
const X = globalThis.__S = sonda ? sonda.criar(Motor) : null;
const { Economy, World, Marcos } = Motor;

const CHOQUES = {
  seca: s => { for (const r of s.climate.regions) { r.event = 'seca'; r.until = s.frame + 960 } },
  geada: s => { for (const r of s.climate.regions) { r.event = 'geada'; r.until = s.frame + 360 } },
  fome: s => { const z = o => { for (const k of Economy.FOOD) if (o.stock[k] > 0) { s.acc.lost[k] += o.stock[k]; o.stock[k] = 0 } }; for (const a of s.agents) { z(a); if (a.cave && a.cave.owner === a) z(a.cave) } },
  peste: s => { for (const a of s.agents.slice(0, Math.ceil(s.agents.length / 4))) a.energy = Math.min(a.energy, 25) }
};
const fn = t => typeof t === 'function' ? t : new Function('return (' + (CHOQUES[t] ? 'null' : t) + ')')();
const t0 = Date.now();
const cfg = Object.assign(Economy.defaults(), over, { seed: semente });
const W = World.make(cfg); cfg.population = Math.min(cfg.population, W.lugares);
const s = Economy.create(cfg, W, World.random(semente + 'sim')), ctx = {};
if (op.dotar) for (const a of s.agents) if (a.adult) for (const k in op.dotar) { a.stock[k] = (a.stock[k] || 0) + op.dotar[k]; s.acc.produced[k] += op.dotar[k] }
if (op.preparar) fn(op.preparar)(s, ctx);
X?.ligar(s);
const parar = op.parar ? fn(op.parar) : null;
const choques = (op.choques || []).map(c => ({ em: c.em, fn: CHOQUES[c.fn] || fn(c.fn), feito: false }));

const acao = {}, pacto = {}, inicios = {}, assinados = {}, normas = {}, eventos = {}, fluxos = {}, somas = {}, serie = [], tempo = {};
let topo = -1e9, ultA = null, ultF = -1, pendingOptions = [];
function finishOptions(){
  const best = pendingOptions.reduce((n,entry)=>Math.max(n,entry[1]),.035);
  for(const [row,value] of pendingOptions)if(value>=best-.5)row.pertoFinal++;
  pendingOptions=[];
}
s.probe = (a, k, v) => {
  if (a !== ultA || s.frame !== ultF) { finishOptions(); ultA = a; ultF = s.frame; topo = -1e9 }
  const o = acao[k] ??= { n: 0, max: -1e9, soma: 0, pos: 0, perto: 0, pertoFinal: 0 };
  o.n++; o.soma += v; if (v > o.max) o.max = v; if (v > 0) o.pos++; if (v > topo - .5) o.perto++; if (v > topo) topo = v; if(Number.isFinite(v))pendingOptions.push([o,v]);
};
s.probePact = (k, ok, ua, ub) => { X?.pacto(ok); const o = pacto[k] ??= { n: 0, ok: 0, pos: 0, ambos: -1e9 }, m = Math.min(ua, ub); o.n++; if (ok) o.ok++; if (m > 0) o.pos++; if (m > o.ambos) o.ambos = m };
const ultT = new Map(); let serial = s.pactSerial || 0, evF = 0, errMax = 0, motivo = 'fim', hist = 0;
// Tudo o que já apareceu na partida, por catálogo: vistos[catálogo][chave] = primeiro minuto (varredura uma vez por minuto).
const vistos = {}, viu = (c, k) => { if (k != null && k !== '') (vistos[c] ??= {})[k] ??= s.tick };
function varrer() {
  for (const a of s.agents) {
    for (const o of [a.stock, a.cave?.stock]) for (const k in o || {}) if (o[k] > .01) viu('bens', k);
    for (const k in a.ills || {}) viu('doencas', k);
    for (const id of a.tech || []) viu('operacoes', String(id).split('(')[0]);
    for (const k of a.designs || []) viu('ideias', k);
    for (const k of a.devKnow || []) viu('aparelhosSabidos', k);
    for (const k of a.crops || []) viu('culturasSabidas', k);
    for (const k of a.roles || []) viu('papeis', k);
    viu('objetivos', a.ideologyGoal?.kind);
    viu('nivelFala', Math.floor(a.langSkill ?? a.langLevel ?? s.cfg.langStartLevel ?? 3));
    if (a.writing_system) viu('escrita', 'sim');
  }
  for (const g of s.groups) { for (const d in g.gov || {}) viu('governo', d + ':' + g.gov[d]?.mode); for (const k in g.basis || {}) if (g.basis[k] > .5) viu('especializacao', k) }
  for (const c of s.world.cells) if (c.crop) viu('culturas', c.crop.kind || 'g');
  for (const n of s.world.animals) if (!n.wild && !n.dead) viu('domesticados', n.species);
  for (const d of s.tech?.devices || []) if (!d.dead) viu('aparelhos', d.type);
  for (const w of s.works || []) { viu('obrasIniciadas', w.type); if (w.done) viu('obrasProntas', w.type) }
  for (const k in s.cons?.F || {}) viu('regimeFundo', s.cons.F[k].regime);
  for (const e of s.reg?.commons?.values?.() || []) viu('regimeRecurso', e.regime);
  for (const z of s.pl?.zones || []) viu('zonas', z.use);
  for (const n of s.ideologyTree?.nodes || []) viu('cismas', n.trigger);
  for (const l of s.lands || []) { viu('terras', l.group != null ? 'grupo' : l.commons ? 'comum' : 'individual'); for (const k in l.rules || {}) if (l.rules[k]) viu('regrasTerra', k) }
  for (const st of s.est?.states || []) viu('estados', st.origin);
  for (const p of s.pacts) for (const c of [...(p.ta || []), ...(p.tb || [])]) viu('clausulas', c.verb + (c.act ? ':' + c.act : ''));
}
const vivos = () => s.agents.filter(a => !a.dead);
while (s.tick < minutos) {
  const tk = s.tick;
  for (let k = 0; k < 400 && s.tick === tk; k++) {
    Economy.advance(s); X?.quadro();
    if (s.frame % 4 === 0) for (const a of s.agents) { const t = a.task; if (t && ultT.get(a.id) !== t) { ultT.set(a.id, t); inicios[t.kind] = (inicios[t.kind] || 0) + 1 } }
    if (s.frame % 30 === 0) for (const a of s.agents) { const k = a.task?.kind || 'parado'; tempo[k] = (tempo[k] || 0) + 1 }
  }
  for (const c of choques) if (!c.feito && s.tick >= c.em) { c.feito = true; c.fn(s, ctx) }
  errMax = Math.max(errMax, Math.abs(s.stats?.error || 0));
  for (const p of s.pacts) if (p.id > serial) { serial = p.id; const k = (p.misunderstood ? '?' : p.group ? 'g:' : '') + p.kind; assinados[k] = (assinados[k] || 0) + 1 }
  for (const r of s.rules) normas[r.kind + (r.scope != null ? '@g' : r.site != null ? '@l' : '')] ??= s.tick;
  for (const e of s.events) if (e.frame > evF) eventos[e.type] = (eventos[e.type] || 0) + 1;
  evF = s.frame;
  const m = s.stats; if (m) { for (const k in m.flows || {}) fluxos[k] = (fluxos[k] || 0) + m.flows[k]; for (const k in m) if (typeof m[k] === 'number' && Number.isFinite(m[k])) somas[k] = (somas[k] || 0) + m[k] }
  varrer(); X?.minuto();
  const al = vivos();
  if (X && (s.tick % 5 === 0 || s.tick >= minutos || !al.length)) X.ponto(somas);
  if (s.tick % 5 === 0 || s.tick >= minutos) serie.push({ t: s.tick, pop: al.length, adultos: al.filter(a => a.adult).length, energia: +(al.reduce((v, a) => v + a.energy, 0) / Math.max(1, al.length)).toFixed(1), fundos: s.world.funds.filter(f => f.built).length, pactos: s.pacts.length, grupos: s.groups.filter(g => g.members.length > 1).length, maiorGrupo: Math.max(0, ...s.groups.map(g => g.members.length)), vAvg: +(al.reduce((v, a) => v + (a.vAvg || 0), 0) / Math.max(1, al.length)).toFixed(2), mem: Math.round(process.memoryUsage().rss / 1e6) });
  if (!al.length) { motivo = 'extinção'; break }
  if (parar && parar(s, ctx)) { motivo = 'sucesso'; break }
}
const obras = {}; for (const w of s.works || []) { const k = w.kind || w.type || w.k; (obras[k] ??= { n: 0, prontas: 0 }).n++; if (w.done || w.built || w.prog >= 1) obras[k].prontas++ }
const disp = {}; for (const d of s.tech?.devices || []) disp[d.type] = (disp[d.type] || 0) + 1;
const crencas = {}; for (const a of s.agents) for (const k in a.instBelief || {}) { const c = k.split(':')[0]; crencas[c] = Math.max(crencas[c] || 0, a.instBelief[k].s || 0) }
const num = o => { const r = {}; for (const k in o || {}) if (typeof o[k] === 'number' && Number.isFinite(o[k])) r[k] = +o[k].toFixed(4); return r };
finishOptions();
for (const o of Object.values(acao)) { o.media = +(o.soma / o.n).toFixed(3); o.max = +o.max.toFixed(3); delete o.soma }
for (const o of Object.values(pacto)) o.ambos = +o.ambos.toFixed(3);
const digital = [s.agents.length, s.agents.reduce((v, a) => v + a.x + a.y, 0), s.agents.reduce((v, a) => v + a.energy, 0), s.pacts.length, s.frame].map(x => +x.toFixed(6)).join('|');
const R = {
  ficha: { ...op.ficha, minutosPedidos: minutos, inicio: new Date(t0).toISOString() }, digital, extra: X?.saida(),
  semente, rotulo, cfg: over, op: { ...op, ficha: undefined, trocas: op.trocas?.length }, minutos: s.tick, motivo, segundos: (Date.now() - t0) / 1000, errMax, alertaContabil: errMax > 1e-8,
  serie, acao, inicios, tempo, pacto, assinados, normas, eventos, fluxos: num(fluxos), somas: num(somas), tot: num(s.tot), wstats: num(s.wstats),
  marcos: Object.fromEntries(Object.entries(s.marcos?.first || {}).map(([k, v]) => [k, Math.round(v.frame / 120)])), marcosDef: Marcos.DEF.map(d => d.id),
  obras, disp, crencas, vistos, moinhos: (s.works || []).filter(w => w.kind === 'moinho').length,
  tecnicas: [...new Set(s.agents.flatMap(a => [...(a.techs || a.tech || [])].map(x => typeof x === 'string' ? x : x?.id ?? x?.key)))].filter(Boolean).length,
  nascimentos: somas.births || 0, mortes: somas.deaths || 0, unioes: s.stats?.unions || 0
};
const txt = JSON.stringify(R);
if (saida) { fs.mkdirSync(path.dirname(path.resolve(saida)), { recursive: true }); fs.writeFileSync(saida, txt) }
console.log(`${rotulo}/${semente} ${s.tick}min ${R.segundos.toFixed(0)}s pop=${serie.at(-1)?.pop} fundos=${serie.at(-1)?.fundos} grupo=${serie.at(-1)?.maiorGrupo} pactos=${Object.values(assinados).reduce((a, b) => a + b, 0)} marcos=${Object.keys(R.marcos).length}/${R.marcosDef.length} err=${errMax.toExponential(1)} mem=${serie.at(-1)?.mem}MB`);
