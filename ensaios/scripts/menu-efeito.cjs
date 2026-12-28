/* Cada campo do menu "Nova simulação" muda alguma coisa? Roda a mesma semente com o campo no extremo e compara com a base.
   Uso, da raiz: node ensaios/scripts/menu-efeito.cjs <parte> <de quantas partes> <saida.json> [semente]
   Resultado por campo: minuto da primeira diferença (null = idêntico até o fim) e resumo do fim. Uma semente diz se o campo está LIGADO, não o tamanho do efeito. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), raiz = path.resolve(__dirname, '..', '..');
const [parte = '0', partes = '1', saida, semente = 'rio'] = process.argv.slice(2).filter(x=>!x.startsWith('--'));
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
const fonte = ordem.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join(';\n');
const novo = () => {globalThis.EntrevalesMods=[];globalThis.EntrevalesMenu=[];return new Function(fonte + ';\nreturn {Economy,World,CatalogoMenu,MenuFamilias,Partida}')()};
function catalogo() {
  const { Economy, CatalogoMenu, MenuFamilias, Partida } = novo();
  const fields = CatalogoMenu.all(), registered = new Set(fields.map(f => f.key)), defaults = Economy.defaults();
  const nonEngine = new Set(['catalogo-menu.js','menu-familias.js','cenarios-menu.js','cavernas-painel.js']);
  const runtime = ordem.filter(f=>!nonEngine.has(f)).map(f=>fs.readFileSync(path.join(raiz,f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'')).join('\n');
  const read=new Set();
  for(const m of runtime.matchAll(/(?:\bs\.cfg|(?<![.\w])cfg)(?:\?\.|\.)([a-zA-Z_$][\w$]*)/g))read.add(m[1]);
  for(const m of runtime.matchAll(/(?:\bs\.cfg|(?<![.\w])cfg)\[['"]([a-zA-Z_$][\w$]*)['"]\]/g))read.add(m[1]);
  // Funcoes que recebem o nome da chave: on(s, 'moerDor'), d(s, 'inicioEscrita'), etc.
  for(const f of ordem.filter(f=>!nonEngine.has(f))){
    const text=fs.readFileSync(path.join(raiz,f),'utf8');
    for(const helper of text.matchAll(/const\s+(\w+)\s*=\s*\(\s*s\s*,\s*(\w+)\s*\)\s*=>\s*(?:Number\()?s\.cfg\[\2\]/g)){
      const call=new RegExp('\\b'+helper[1]+'\\(\\s*s\\s*,\\s*[\"\']([A-Za-z_$][\\w$]*)[\"\']\\s*\\)','g');
      for(const m of text.matchAll(call))read.add(m[1]);
    }
  }
  const dynamic=new Set(Partida.CAMPOS.map(f=>f.key));
  const internal=MenuFamilias.internal;
  const uncovered=[...new Set([...read,...Object.keys(defaults)])].filter(k=>!registered.has(k)&&!Object.hasOwn(internal,k)).sort();
  const unread=fields.filter(f=>!read.has(f.key)&&!dynamic.has(f.key)&&!new RegExp('\\.'+f.key+'\\b').test(runtime)).map(f=>f.key).sort();
  const offMissing=MenuFamilias.families.flatMap(x=>x.off.filter(k=>!registered.has(k)).map(k=>x.id+':'+k));
  const result={campos:fields.length,familias:MenuFamilias.families.length,semCadastro:uncovered,semLeitura:unread,comandosSemCampo:offMissing};
  console.log(JSON.stringify(result,null,2));
  return result;
}
if(process.argv.includes('--catalogo')){
  const result=catalogo();
  process.exitCode=result.semCadastro.length||result.semLeitura.length||result.comandosSemCampo.length?1:0;
  return;
}

const T = {
  population: 20, funds: [1, 10], scarcityF: .9, scarcityW: .9, scarcityS: .9, growth: 3, spoilage: .9, fertility: 3, prodG: 3, wild: 3, docile: 3, hunting: 3, prodS: 3, mapSize: 1.4,
  ecology: 3, climate: 3, disease: 3, cuisine: 3, innovation: 3, rho: .9, prodF: 3, prodW: 3, prodK: 3, utility: 3, disutility: 3, crowding: 3, collective: 3, altruism: 3, pressure: 3,
  gossip: 3, punishment: 3, war: 3, institutions: 3, trail: 20, evolve: false, pyramid: 0, fecundity: 3, mortality: 3, nightDanger: 3, fireSpread: 3, drift: 3, conformity: 3,
  diversity: 3, learning: 3, specialization: 3, languages: 8, langDrift: 3
};
if(process.argv.includes('--todos')){
  const {CatalogoMenu}=novo();
  for(const f of CatalogoMenu.all()){if(f.type==='seed')continue;if(f.type==='toggle')T[f.key]=f.numeric?Number(!CatalogoMenu.checked(f,f.default)):!CatalogoMenu.checked(f,f.default);else if(Number.isFinite(f.max))T[f.key]=f.default===f.max?f.min:f.max}
}
const casos = Object.entries(T).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map(x => [k, x])).filter((_, i) => i % +partes === +parte);
const MIN = 8;
function rodar(over) {
  const { Economy, World } = novo(), cfg = Object.assign(Economy.defaults(), over, { seed: semente }), W = World.make(cfg);
  cfg.population = Math.min(cfg.population, W.lugares);
  const s = Economy.create(cfg, W, World.random(semente + 'sim')), marca = [];
  const h = () => { let x = 0; for (const a of s.agents) x += a.x * 3 + a.y * 7 + a.energy * 11 + Object.values(a.stock).reduce((p, q) => p + (q || 0), 0) * 13; return +x.toFixed(6) };
  marca.push(h());
  return { s, W, marca, passo() { for (let i = 0; i < 120; i++) Economy.advance(s); marca.push(h()) } };
}
const base = rodar({}); for (let m = 0; m < MIN; m++) base.passo();
const R = [];
for (const [k, v] of casos) {
  const r = rodar({ [k]: v }); let dif = r.marca[0] !== base.marca[0] ? 0 : null;
  for (let m = 1; m <= MIN && dif === null; m++) { r.passo(); if (r.marca[m] !== base.marca[m]) dif = m }
  R.push({ campo: k, valor: v, difereNoMinuto: dif }); console.log(k, v, 'difere no min', dif);
}
if (saida) fs.writeFileSync(saida, JSON.stringify({ semente, minutos: MIN, casos: R }));
