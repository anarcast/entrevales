/* Inventário de mecânicas: lê os catálogos direto do código e cruza com as saídas do censo-mecanicas.cjs.
   Uso, da raiz: node ensaios/scripts/inventario-mecanicas.cjs <pasta do censo> <prefixo da base> <prefixo das correções|-> <saida.md> [pasta dos cenários]
   Com a variável de ambiente INVENTARIO_JSON=<arquivo>, grava também cada item com o que houve em cada partida (é o que o mapa interativo lê: docs/mapa).
   Estados de cada item:
     ocorre      aconteceu em ao menos uma partida da base (com o número de sementes)
     só corrigido  não aconteceu na base, mas aconteceu nas partidas com as correções em teste
     só cenário   só aconteceu com a situação montada em t0 (cenarios-mecanicas.cjs)
     avaliada    a pessoa considerou a opção, com valor positivo, e nunca a escolheu
     sem valor   considerada, sempre com valor <= 0
     nunca       a opção nem chegou a ser considerada (portão anterior fechado) ou o objeto nunca existiu */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const {moved: counterMoved, total: counterTotal} = require('./contadores-censo.cjs');
const raiz = path.resolve(__dirname, '..', '..');
const [, , pasta, preB, preC = '-', saida, pastaCen] = process.argv;
const ler = p => p === '-' ? [] : fs.readdirSync(pasta).filter(f => p.split(',').some(q => f.startsWith(q)) && f.endsWith('.json') && f !== 'lista.json').map(f => JSON.parse(fs.readFileSync(path.join(pasta, f), 'utf8')));
const B = ler(preB), C = ler(preC), E = pastaCen ? fs.readdirSync(pastaCen).filter(f => /^(cen|C)-.*\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(pastaCen, f), 'utf8'))) : [];
const src = {}; for (const f of fs.readdirSync(raiz)) if (f.endsWith('.js') && !f.endsWith('-prior.js')) src[f] = fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r/g, '');

// Lê um catálogo `const NOME={...}` ou `[...]` ou `new Set([...])`, mesmo privado do módulo.
function catalogo(arq, nome) {
  const t = src[arq], m = new RegExp('const ' + nome + '\\s*=\\s*(new Set\\()?').exec(t); if (!m) throw new Error(arq + ' ' + nome);
  let i = m.index + m[0].length; const a0 = i; let n = 0, q = null;
  for (; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '/' && t[i + 1] === '/') { i = t.indexOf('\n', i); continue }
    if (c === '/' && t[i + 1] === '*') { i = t.indexOf('*/', i) + 1; continue }
    if ('{[('.includes(c)) n++; else if ('}])'.includes(c) && --n === 0) { i++; break }
  }
  const amb = new Proxy({}, { has: (o, k) => k !== 'undefined', get: (o, k) => k === Symbol.unscopables ? undefined : k in globalThis ? globalThis[k] : () => 0 });
  const v = new Function('amb', 'with(amb){return (' + t.slice(a0, i) + ')}')(amb);
  return Array.isArray(v) ? Object.fromEntries(v.map((x, j) => [typeof x === 'string' ? x : j, x])) : v;
}
const L = [];
const w = (...x) => L.push(x.join(''));
const conta = { ocorre: 0, 'só corrigido': 0, 'só cenário': 0, avaliada: 0, 'sem valor': 0, nunca: 0 };
const total = {};
const som = (R, f) => R.reduce((v, r) => v + (f(r) || 0), 0), quantas = (R, f) => R.filter(r => f(r)).length;
const itens = [];
function estado(sec, fato, aval, pos, info) {
  const b = quantas(B, fato), c = quantas(C, fato), n = [...new Set(E.filter(r => fato(r)).map(r => r.rotulo))];
  const e = b ? 'ocorre' : c ? 'só corrigido' : n.length ? 'só cenário' : aval && som(B, pos) > 0 ? 'avaliada' : aval && som(B, aval) > 0 ? 'sem valor' : 'nunca';
  if (info) itens.push({ sec, ...info, e, cen: !b && n.length ? n : undefined, p: B.map(r => { if (!fato(r)) return null; const m = info.min?.(r); return Number.isFinite(m) ? m : -1 }), min: undefined });
  conta[e]++; ((total[sec] ??= {})[e] ??= 0); total[sec][e]++;
  return { e, txt: e === 'ocorre' ? `ocorre (${b}/${B.length})` : e === 'só corrigido' ? `**só corrigido** (${c}/${C.length})` : e === 'só cenário' ? '**só cenário** (' + n.join(', ') + ')' : e === 'nunca' ? '**nunca**' : '**' + e + '**' };
}
const nomeDe = v => v == null ? '' : typeof v === 'string' ? v : v.name || v.nome || (typeof v.label === 'string' ? v.label : typeof v.label === 'function' ? (() => { try { return v.label(.2, 'all') } catch { return '' } })() : '') || '';
const minutoDe = (titulo, k, f) => f.min || (titulo === 'Marcos políticos' ? r => r.marcos[k] : titulo.startsWith('Normas (') ? r => Math.min(...['', '@g', '@l'].map(x => r.normas[k + x] ?? Infinity)) : titulo.startsWith('Normas de lugar') ? r => r.normas[k + '@l'] : null);
function tabela(titulo, linhas, fatoDe, nota) {
  w('\n### ', titulo); if (nota) w('\n', nota);
  w('\n| chave | o que é | estado |\n|---|---|---|');
  for (const [k, n] of linhas) w('| `', k, '` | ', String(n || '').replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 170), ' | ', estado(titulo, fatoDe(k), null, null, { k: String(k), n: String(n || '').replace(/\s+/g, ' ').slice(0, 170), min: minutoDe(titulo, k, fatoDe(k)) }).txt, ' |');
}
const visto = cat => k => Object.assign(r => r.vistos?.[cat]?.[k] != null, { min: r => r.vistos?.[cat]?.[k] });
const ent = o => Object.entries(o).map(([k, v]) => [k, nomeDe(v)]);
const fin = k => r => (r.tot?.['fin_' + k] || 0) + (r.inicios?.[k] || 0) > 0;

// ---------- 1. Ações ----------
const kinds = new Map();
for (const f in src) for (const m of src[f].matchAll(/consider\(\s*\{\s*kind:\s*'(\w+)'/g)) (kinds.get(m[1]) || kinds.set(m[1], new Set()).get(m[1])).add(f);
for (const r of [...B, ...C, ...E]) for (const k of [...Object.keys(r.acao), ...Object.keys(r.inicios)]) if (!kinds.has(k)) kinds.set(k, new Set(['(sem consider)']));
const ACTS = { ...catalogo('conduct.js', 'MORE'), ...catalogo('conduct.js', 'ACTS') };
w('## 1. Tudo o que uma pessoa pode fazer (ações)\n\nNúmeros somados na base: vezes avaliada · com valor positivo · a menos de 0,5 da melhor · iniciada · terminada · maior valor.\n');
w('| ação | nome | onde | avaliada | valor>0 | quase | iniciada | terminada | máx. | estado |\n|---|---|---|---:|---:|---:|---:|---:|---:|---|');
const linA = [...kinds].map(([k, fs_]) => { const g = c => som(B, r => r.acao[k]?.[c]); return { k, fs_, n: g('n'), pos: g('pos'), pt: g('perto'), ini: som(B, r => r.inicios[k]), fim: som(B, r => r.tot['fin_' + k]), max: Math.max(-1e9, ...B.map(r => r.acao[k]?.max ?? -1e9)) } }).sort((a, b) => b.ini - a.ini || b.pos - a.pos || b.n - a.n);
for (const x of linA) w('| `', x.k, '` | ', ACTS[x.k] || '', ' | ', [...x.fs_].join(', '), ' | ', x.n, ' | ', x.pos, ' | ', x.pt, ' | ', x.ini, ' | ', x.fim, ' | ', x.max > -1e8 ? x.max.toFixed(1) : '', ' | ', estado('Ações', fin(x.k), r => r.acao[x.k]?.n, r => r.acao[x.k]?.pos, { k: x.k, n: ACTS[x.k] || '', arq: [...x.fs_], num: { avaliada: x.n, 'valor > 0': x.pos, 'quase escolhida': x.pt, iniciada: x.ini, terminada: x.fim }, max: x.max > -1e8 ? +x.max.toFixed(1) : null }).txt, ' |');

// ---------- 2. Pactos ----------
const pk = new Map();
for (const f in src) for (const m of src[f].matchAll(/push\(\s*\{\s*kind:\s*'([^']+)'[^\n]*?(?:make:|grid:)/g)) (pk.get(m[1]) || pk.set(m[1], new Set()).get(m[1])).add(f);
const semG = k => k.replace(/^[g?]:?/, m => m === 'g:' || m === '?' ? '' : m);
for (const r of [...B, ...C, ...E]) for (const k of [...Object.keys(r.pacto), ...Object.keys(r.assinados)]) { const q = semG(k); if (!pk.has(q)) pk.set(q, new Set(['(composto)'])) }
w('\n## 2. Tudo o que duas partes podem combinar (pactos)\n\nOferecido · bom para os dois lados (utilidade > 0) · passou no custo de oportunidade · assinado. Junta pactos entre pessoas e entre grupos.\n');
w('| pacto | onde | oferecido | bom p/ ambos | viável | assinado | melhor ganho mútuo | estado |\n|---|---|---:|---:|---:|---:|---:|---|');
const P = (r, k, c) => (r.pacto[k]?.[c] || 0) + (r.pacto['g:' + k]?.[c] || 0), A = (r, k) => (r.assinados[k] || 0) + (r.assinados['g:' + k] || 0);
for (const x of [...pk].map(([k, f]) => ({ k, f, n: som(B, r => P(r, k, 'n')), pos: som(B, r => P(r, k, 'pos')), ok: som(B, r => P(r, k, 'ok')), as: som(B, r => A(r, k)), max: Math.max(-1e9, ...B.flatMap(r => [r.pacto[k]?.ambos ?? -1e9, r.pacto['g:' + k]?.ambos ?? -1e9])) })).sort((a, b) => b.as - a.as || b.pos - a.pos || b.n - a.n))
  w('| ', x.k, ' | ', [...x.f].join(', '), ' | ', x.n, ' | ', x.pos, ' | ', x.ok, ' | ', x.as, ' | ', x.max > -1e8 ? x.max.toFixed(2) : '', ' | ', estado('Pactos', r => A(r, x.k) > 0, r => P(r, x.k, 'n'), r => P(r, x.k, 'pos'), { k: x.k, n: '', arq: [...x.f], num: { oferecido: x.n, 'bom para ambos': x.pos, 'passou no custo': x.ok, assinado: x.as }, max: x.max > -1e8 ? +x.max.toFixed(2) : null }).txt, ' |');
const verbos = new Set(); for (const f in src) for (const m of src[f].matchAll(/\bC\('(\w+)'/g)) verbos.add(m[1]);
tabela('Verbos das cláusulas', [...verbos].sort().map(k => [k, '']), k => r => Object.keys(r.vistos?.clausulas || {}).some(c => c === k || c.startsWith(k + ':')), 'Peças com que os pactos são montados. As cláusulas `do`/`not` aceitam qualquer ação da seção 1, qualquer alvo e qualquer condição da lista de fatos.');

// ---------- 3. Normas ----------
w('\n## 3. Regras, normas e governo');
const NOR = { ...ent(catalogo('social.js', 'RULES')).reduce((o, [k, n]) => (o[k] = n, o), {}), ...ent(catalogo('conduct.js', 'NORMS')).reduce((o, [k, n]) => (o[k] = n, o), {}), ...ent(catalogo('claims.js', 'NORMS')).reduce((o, [k, n]) => (o[k] = n, o), {}) };
const MIR = catalogo('conduct.js', 'MIRROR');
tabela('Normas (costumes que podem virar regra)', Object.entries(NOR).map(([k, n]) => [k, n + (MIR[k] ? ' · espelho: `' + MIR[k] + '`' : '')]), k => r => ['', '@g', '@l'].some(x => r.normas[k + x] != null));
const DOM = catalogo('polity.js', 'DOMAIN_TEXT'), MODO = catalogo('polity.js', 'MODE_TEXT');
tabela('Quem decide em cada domínio', Object.keys(DOM).flatMap(d => Object.keys(MODO).map(m => [d + ':' + m, DOM[d] + ': ' + MODO[m]])), visto('governo'));
tabela('Normas de lugar votadas', ent(catalogo('polity.js', 'LOCAL_TEXT')), k => r => r.normas[k + '@l'] != null);
tabela('Regimes de fundo comum', ent(catalogo('conselhos.js', 'NOME')), visto('regimeFundo'));
tabela('Regimes de acesso a recurso', ent(catalogo('regras.js', 'REGIMES')), visto('regimeRecurso'));
tabela('Origens de Estado', ent(catalogo('estado.js', 'ORIGIN')), visto('estados'));
tabela('Regras sobre terra', ent(catalogo('lands.js', 'RULES')), visto('regrasTerra'));
tabela('Formas de terra', [['individual', 'terra de uma pessoa'], ['grupo', 'terra de um grupo'], ['comum', 'terra aberta a todos']], visto('terras'));
tabela('Especialização do grupo', ent(catalogo('espec.js', 'LABEL')), visto('especializacao'));
tabela('Marcos políticos', [...src['marcos.js'].matchAll(/mark\('(\w+)','(\w+)','([^']+)'/g)].map(m => [m[1], m[3]]).concat(Object.keys(catalogo('estado.js', 'ORIGIN')).map(k => ['estado_' + k, 'Estado por ' + k])).concat(Object.entries(catalogo('marcos.js', 'CHANNEL_NAME')).map(([k, n]) => ['canal_' + k, n])), k => r => r.marcos[k] != null);

// ---------- 4. Construir ----------
w('\n## 4. Tudo o que se constrói');
const OB = catalogo('works.js', 'DESIGNS');
tabela('Obras (ideia → começo → pronta)', Object.entries(OB).map(([k, d]) => [k, d.name + ' · partes: ' + d.parts.map(p => p[0]).join(', ') + (d.collective ? ' · coletiva' : ' · doméstica') + (d.needs ? ' · exige ' + d.needs : '')]), visto('obrasProntas'));
tabela('Aparelhos', ent(catalogo('technic.js', 'DEVICES')), visto('aparelhos'));
const constr = { buildfire: 'fireBuilt', buildsmithy: 'ferBuilt', buildarchive: 'regBuilt', buildgauge: 'gaugeBuilt', buildmarker: 'markerBuilt', digwell: 'watWells', digditch: 'watDitch', placebox: 'landFund', fenceland: 'landFence' };
tabela('Construções com ação própria', Object.entries(constr).map(([k, c]) => [k, ACTS[k] || c]), k => r => (r.tot?.[constr[k]] || 0) > 0 || (r.tot?.['fin_' + k] || 0) - (r.tot?.['fin0_' + k] || 0) > 0);
tabela('Zonas e planejamento urbano', Object.keys(catalogo('planejamento.js', 'USES')).map(k => [k, 'zona de ' + k]), visto('zonas'));

// ---------- 5. Técnica ----------
w('\n## 5. Técnica, bens e natureza');
tabela('Operações técnicas', ent(catalogo('technic.js', 'OPS')).map(([k]) => [k, '']), visto('operacoes'), '"Ocorre" = alguém sabe uma receita com essa operação (inclui o saber inicial).');
tabela('Bens básicos', ent(catalogo('economy.js', 'GOODS')), visto('bens'), 'Fora desta lista, a técnica cria bens novos por combinação (pão, vaso, faca, mochila, roupa...).');
tabela('Depósitos naturais', ent(catalogo('nature.js', 'DEPOSITS')), k => r => r.vistos?.bens?.[k] != null, '"Ocorre" = alguém já teve o bem.');
tabela('Animais domesticáveis', Object.entries(catalogo('nature.js', 'SPECIES')).filter(([, v]) => v.tame).map(([k, v]) => [k, v.name]), visto('domesticados'));
tabela('Culturas de roça', ent(catalogo('agro.js', 'CROPS')), visto('culturas'));
tabela('Doenças', ent(catalogo('health.js', 'DIS')), visto('doencas'));
w('\nPreparos de remédio: ', Object.values(catalogo('health.js', 'METHODS')).map(x => x.name).join(', '), '. Modos de cozinhar: ', Object.values(catalogo('cuisine.js', 'METH')).map(x => x.name).join(', '), '. Biomas: ', Object.values(catalogo('world.js', 'BIOMES')).join(', '), '. Eventos de clima: ', Object.values(catalogo('climate.js', 'EVENTS')).join(', '), '.');

// ---------- 6. Cultura ----------
w('\n## 6. Cultura, religião, moral e objetivos');
tabela('Objetivos de cada pessoa', Object.keys(catalogo('ideology.js', 'GOAL_ACTIONS')).map(k => [k, '']), visto('objetivos'));
tabela('Cismas ideológicos', ent(catalogo('ideology-tree.js', 'BRANCHES')), visto('cismas'));
w('\nEixos contínuos (não são eventos; cada pessoa tem um valor): cultura (', Object.values(catalogo('life.js', 'TRAIT_TEXT')).join('; '), '); religião (', Object.keys(catalogo('relig.js', 'AXES')).join(', '), '); ontologia (', Object.keys(catalogo('relig.js', 'ONTO')).join(', '), '); moral (', Object.keys(catalogo('moral.js', 'BASIS')).join(', '), ', kin_gender_ctrl, sanction_mode, codification).');
const cren = new Set(['credit', 'fund', 'group', 'house', 'labor', 'moral', 'pact', 'rule', 'sacra', 'state', 'muni', 'relig']); for (const r of [...B, ...C, ...E]) for (const k in r.crencas || {}) cren.add(k);
tabela('Crenças institucionais fortes (≥ 0,55)', [...cren].sort().map(k => [k, 'crença do tipo ' + k + ':*']), k => r => (r.crencas?.[k] || 0) >= .55);
tabela('Fatos que uma regra pode citar', ent(catalogo('cond.js', 'FACTS')), () => () => true, 'Vocabulário das condições ("quando"). Disponíveis sempre; aqui não há ocorrência a medir.');

// ---------- 7. Contadores ----------
const cnt = new Map(), families = new Set(), add = (k, f, family = false) => { if (!/^(fin0?_|zz)/.test(k)) { (cnt.get(k) || cnt.set(k, new Set()).get(k)).add(f); if(family)families.add(k); } };
for (const f in src) { if (['analysis.js', 'app.js', 'editor.js', 'monitor.js', 'marcos.js', 'bancada.js', 'bateria.js', 'laboratorio.js'].includes(f)) continue; const t = src[f];
  for (const m of t.matchAll(/tally\(s,\s*'(\w+)'(\s*\+)?/g)) add(m[1], f, !!m[2]);
  for (const m of t.matchAll(/\b(?:t|T|tt|T\(s\)|s\.tot)\.(\w+) ?= ?\((?:t|T|tt|T\(s\)|s\.tot)\.\1 ?\|\| ?0\)/g)) add(m[1], f);
  for (const m of t.matchAll(/\(s\.tot ?\?\?= ?\{\}\)\.(\w+) ?=/g)) add(m[1], f) }
const mov = (R, k) => quantas(R, r => counterMoved(r.tot,k,families.has(k))), porArq = {};
for (const [k, fs_] of cnt) for (const f of fs_) (porArq[f] ??= []).push(k);
w('\n## 7. Efeitos medidos por módulo (contadores `s.tot.*`)\n\nCada contador marca um efeito concreto de um mecanismo. **Parados** = nunca saíram do zero em nenhuma partida da base.\n\n| módulo | contadores | ativos na base | parados na base (✚ = voltou com as correções; ◦ = só em cenário) |\n|---|---:|---:|---|');
let cT = 0, cA = 0, cV = 0, cE = 0;
for (const f of Object.keys(porArq).sort()) { const ks = porArq[f].sort(), at = ks.filter(k => mov(B, k)), pa = ks.filter(k => !mov(B, k)); cT += ks.length; cA += at.length; cV += pa.filter(k => mov(C, k)).length; cE += pa.filter(k => !mov(C, k) && mov(E, k)).length;
  w('| ', f, ' | ', ks.length, ' | ', at.length, ' | ', pa.map(k => '`' + k + '`' + (mov(C, k) ? '✚' : mov(E, k) ? '◦' : '')).join(' ') || 'nenhum', ' |') }
const flags = new Map(); for (const f in src) for (const m of src[f].matchAll(/cfg\.([A-Za-z_]\w*)/g)) (flags.get(m[1]) || flags.set(m[1], new Set()).get(m[1])).add(f);
w('\n## 8. Chaves de configuração (`cfg.*`): ', flags.size, '\n\n', [...flags].sort((a, b) => a[0].localeCompare(b[0])).map(([k, f]) => '`' + k + '` (' + [...f].slice(0, 2).join(', ').replace(/\.js/g, '') + ')').join(' · '));
w('\n## 9. Módulos\n\n| módulo | linhas | o que faz |\n|---|---:|---|');
for (const f of Object.keys(src).sort()) { const cab = (src[f].match(/^\s*\/\*([\s\S]*?)\*\//) || src[f].match(/^\s*\/\/(.*)/) || [])[1] || ''; w('| ', f, ' | ', src[f].split('\n').length, ' | ', cab.replace(/\s+/g, ' ').replace(/\|/g, '/').trim().replace(new RegExp('^' + f.replace('.', '\\.') + '\\s*[—-]\\s*', 'i'), '').slice(0, 190), ' |') }

const R0 = [];
R0.push('| parte do mapa | itens | ocorre | só com as correções | só em cenário | avaliada e nunca escolhida | avaliada sem valor | nunca |\n|---|---:|---:|---:|---:|---:|---:|---:|');
const C5 = Object.keys(conta), sem = 'Fatos que uma regra pode citar';
for (const s of Object.keys(total)) if (s !== sem) { const t = total[s]; R0.push('| ' + s + ' | ' + C5.reduce((v, k) => v + (t[k] || 0), 0) + ' | ' + C5.map(k => t[k] || 0).join(' | ') + ' |') }
const T5 = C5.map(k => Object.keys(total).filter(s => s !== sem).reduce((v, s) => v + (total[s][k] || 0), 0));
R0.push('| **Total** | **' + T5.reduce((a, b) => a + b, 0) + '** | ' + T5.map(x => '**' + x + '**').join(' | ') + ' |');
R0.push(`\nContadores de efeito: ${cT}; ativos na base: ${cA}; parados: ${cT - cA}, dos quais ${cV} voltaram com as correções e ${cE} só se moveram em cenário.`);
const txt = '<!-- GERADO por ensaios/scripts/inventario-mecanicas.cjs; não editar à mão -->\n# Mapa de todas as mecânicas\n\nCada linha é uma coisa que o jogo permite fazer, construir, combinar, votar ou sofrer, com o estado medido no censo. **ocorre (x/y)**: em x de y partidas da base; **só corrigido**: só com as trocas da Reforma 1 em memória; **só cenário**: só com a situação montada; **avaliada**: teve valor positivo e nunca foi escolhida; **sem valor**: sempre ≤ 0; **nunca**: nem chegou a ser opção. "Nunca" em poucas partidas curtas indica onde olhar, não prova impossibilidade; bens e aparelhos são lidos uma vez por minuto.\n\nPara refazer: `node ensaios/scripts/inventario-mecanicas.cjs <pasta do censo> <base> <correções> docs/planos/MAPA_MECANICAS.md <pasta dos cenários>`.\n\n## 0. Resumo\n\nBase: ' + B.length + ' partidas (' + B.map(r => r.semente + ' ' + r.minutos + ' min').join(', ') + '). Correções em teste: ' + C.length + ' partidas (' + [...new Set(C.map(r => r.rotulo))].join(', ') + '). Cenários: ' + ([...new Set(E.map(r => r.rotulo))].join(', ') || 'nenhum') + '.\n\n' + R0.join('\n') + '\n\n' + L.join('\n') + '\n';
if (saida) fs.writeFileSync(saida, txt); else process.stdout.write(txt);
if (process.env.INVENTARIO_JSON) {
  // Resumo por partida e por módulo, para o mapa interativo.
  const contador = {}; for (const [k, fs_] of cnt) for (const f of fs_) (contador[f] ??= {})[k] = { n: mov(B,k), media: +(som(B, r => counterTotal(r.tot,k,families.has(k))) / Math.max(1, B.length)).toPrecision(3), ...(families.has(k)?{familia:true}:{}) };
  const chaves = {}; for (const [k, fs_] of flags) for (const f of fs_) (chaves[f] ??= []).push(k);
  const tempo = {}; let tt = 0; for (const r of B) for (const k in r.tempo || {}) { tempo[k] = (tempo[k] || 0) + r.tempo[k]; tt += r.tempo[k] }
  for (const k in tempo) tempo[k] = +(100 * tempo[k] / Math.max(1, tt)).toFixed(2);
  const partidas = B.map(r => ({ rotulo: r.rotulo, semente: r.semente, minutos: r.minutos, pop: r.serie.at(-1)?.pop, energia: r.serie.at(-1)?.energia, grupos: r.serie.at(-1)?.grupos, pactos: r.serie.at(-1)?.pactos, mortes: r.mortes, nascimentos: r.nascimentos, erro: r.errMax, fluxos: Object.fromEntries(Object.entries(r.fluxos || {}).map(([k, v]) => [k, Math.round(v)])) }));
  fs.writeFileSync(process.env.INVENTARIO_JSON, '{"quando":' + JSON.stringify(process.env.INVENTARIO_DATA || new Date().toISOString().slice(0, 10)) + ',\n"partidas":' + JSON.stringify(partidas) + ',\n"tempo":' + JSON.stringify(tempo) + ',\n"contadores":' + JSON.stringify(contador) + ',\n"chaves":' + JSON.stringify(chaves) + ',\n"itens":[\n' + itens.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n');
}
console.log(R0.join('\n'));
