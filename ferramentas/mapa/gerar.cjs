/* Gerador do mapa interativo das mecânicas (docs/mapa/LEIA.md).
   node ferramentas/mapa/gerar.cjs              gera Mapa.html na raiz (não versionado)
   node ferramentas/mapa/gerar.cjs --conferir   só confere os arquivos de docs/mapa; sai com erro se houver referência quebrada
   node ferramentas/mapa/gerar.cjs --sem-issues não consulta o GitHub
   node ferramentas/mapa/gerar.cjs --ver=moinho mostra uma caixa e suas ligações em texto
   node ferramentas/mapa/gerar.cjs --visao      regera docs/mapa/VISAO.md (figuras que o GitHub desenha)
   Junta quatro fontes: o código (.js da raiz), docs/mapa/*.json (o que pessoas e IAs escrevem), docs/mapa/dados/bateria.json (medido) e as Issues (gh). */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFile, execFileSync } = require('node:child_process');
const REPO = 'anarcast/entrevales';
const SEC = {
  'Ações': ['acao', 'Ações', 'economy.js'], 'Pactos': ['pacto', 'Pactos', 'social.js'], 'Verbos das cláusulas': ['verbo', 'Verbos das cláusulas', 'social.js'],
  'Normas (costumes que podem virar regra)': ['norma', 'Normas', null], 'Quem decide em cada domínio': ['decide', 'Quem decide', 'polity.js'], 'Normas de lugar votadas': ['lugar', 'Normas de lugar', 'polity.js'],
  'Regimes de fundo comum': ['fundo', 'Regimes de fundo comum', 'conselhos.js'], 'Regimes de acesso a recurso': ['recurso', 'Regimes de acesso a recurso', 'regras.js'], 'Origens de Estado': ['origem', 'Origens de Estado', 'estado.js'],
  'Regras sobre terra': ['terra', 'Regras sobre terra', 'lands.js'], 'Formas de terra': ['forma', 'Formas de terra', 'lands.js'], 'Especialização do grupo': ['espec', 'Especialização do grupo', 'espec.js'], 'Marcos políticos': ['marco', 'Marcos políticos', 'marcos.js'],
  'Obras (ideia → começo → pronta)': ['obra', 'Obras', 'works.js'], 'Aparelhos': ['aparelho', 'Aparelhos', 'technic.js'], 'Construções com ação própria': ['construir', 'Construções com ação própria', null], 'Zonas e planejamento urbano': ['zona', 'Zonas', 'planejamento.js'],
  'Operações técnicas': ['operacao', 'Operações técnicas', 'technic.js'], 'Bens básicos': ['bem', 'Bens', 'economy.js'], 'Depósitos naturais': ['deposito', 'Depósitos naturais', 'nature.js'], 'Animais domesticáveis': ['animal', 'Animais domesticáveis', 'nature.js'],
  'Culturas de roça': ['cultura', 'Culturas de roça', 'agro.js'], 'Doenças': ['doenca', 'Doenças', 'health.js'], 'Objetivos de cada pessoa': ['objetivo', 'Objetivos', 'ideology.js'], 'Cismas ideológicos': ['cisma', 'Cismas', 'ideology-tree.js'],
  'Crenças institucionais fortes (≥ 0,55)': ['crenca', 'Crenças fortes', 'reify.js'], 'Fatos que uma regra pode citar': ['fato', 'Fatos que uma regra cita', 'cond.js']
};
const CONSTR = { buildfire: 'fogueiras.js', buildsmithy: 'ferraria.js', buildarchive: 'registro.js', buildgauge: 'pluviometro.js', buildmarker: 'marcador.js', digwell: 'agua.js', digditch: 'agua.js', placebox: 'oficios.js', fenceland: 'lands.js' };
const semComentario = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const limpo = t => t.replace(/\s+/g, ' ').trim();

function pastaJson(dir, erros) {
  const o = {}; if (!fs.existsSync(dir)) return o;
  for (const f of fs.readdirSync(dir).sort()) if (f.endsWith('.json')) try { o[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '')) } catch (e) { erros.push(path.basename(dir) + '/' + f + ': JSON inválido (' + e.message + ')') }
  return o;
}
// O GitHub às vezes demora meio minuto: a última resposta fica guardada na pasta temporária do sistema.
const COPIA = path.join(require('node:os').tmpdir(), 'mapa-entrevales-issues.json'), CONSULTA = ['issue', 'list', '--repo', REPO, '--state', 'all', '--limit', '1000', '--json', 'number,title,state,labels,body'];
const guardadas = max => { try { return Date.now() - fs.statSync(COPIA).mtimeMs < max ? JSON.parse(fs.readFileSync(COPIA, 'utf8')) : null } catch { return null } };
function issues() {
  const c = guardadas(600000); if (c) return c;
  try { const t = execFileSync('gh', CONSULTA, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], timeout: 110000 }), o = JSON.parse(t); fs.writeFileSync(COPIA, t); return o } catch { return guardadas(Infinity) }
}
const issuesDepois = f => execFile('gh', CONSULTA, { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 180000 }, (e, t) => { let o = null; if (!e) try { o = JSON.parse(t); fs.writeFileSync(COPIA, t) } catch { } f(o) });

// Comentário logo acima de cada função: diz o que a ponte faz.
function comentarios(t) {
  const o = Object.create(null), ls = t.split('\n');
  ls.forEach((l, i) => { const m = i && /^[ \t]*(?:(?:async )?function (\w+)\b|(?:const|let) (\w+)\s*=)/.exec(l), fn = m && (m[1] || m[2]); if (!fn || fn in o) return; const c = []; for (let j = i - 1; j >= 0 && /^\s*\/\//.test(ls[j]); j--) c.unshift(ls[j].replace(/^\s*\/\/\s?/, '')); o[fn] = limpo(c.join(' ')).slice(0, 260) || undefined });
  return o;
}
let lido = null; // o código não muda entre uma gravação e outra: a leitura fica na memória do servidor
function ligacoesDoCodigo(cru, src, global_, dono) {
  const chave = JSON.stringify([Object.values(cru).map(t => require('node:crypto').createHash('md5').update(t).digest('base64')), dono]); if (lido?.chave === chave) return lido;
  const uso = Object.create(null), funcoes = Object.create(null), gl = Object.entries(global_), com = {};
  const oque = (f, fn) => (com[f] ??= comentarios(cru[f]))[fn];
  for (const f in src) for (const [g, d] of gl) {
    if (d === f || !src[f].includes(g)) continue;
    for (const m of src[f].matchAll(new RegExp('(?<![\\w.$\'"])' + g + '\\s*(?:\\?\\.|\\.)\\s*([a-zA-Z_]\\w*)', 'g'))) { const E = uso[f + '>' + d] ??= { fn: Object.create(null), mem: [] }, k = g + '.' + m[1]; E.fn[k] = (E.fn[k] || 0) + 1; funcoes[k] ??= oque(d, m[1]) || '' }
  }
  const W = Object.create(null), R = Object.create(null), COMUM = new Set(['length', 'kind', 'name', 'type', 'stock', 'dead', 'done', 'prototype', 'value', 'text', 'style', 'textContent', 'innerHTML', 'className', 'onclick', 'fillStyle', 'strokeStyle', 'checked', 'disabled', 'title', 'hidden']);
  for (const f in src) { if (dono[f] === 'painel') continue;
    for (const m of src[f].matchAll(/\b[A-Za-z]{1,3}\.([a-zA-Z_]\w{3,})\s*(?:=(?![=>])|\?\?=|\+=|-=|\+\+|\|\|=)/g)) (W[m[1]] ??= new Set()).add(f);
    for (const m of src[f].matchAll(/\.([a-zA-Z_]\w{3,})\b(?!\s*\()/g)) (R[m[1]] ??= new Set()).add(f) }
  for (const q in W) { if (W[q].size !== 1 || COMUM.has(q)) continue; const o = [...W[q]][0], L = [...R[q]].filter(f => f !== o); if (!L.length || L.length > 6) continue; for (const f of L) (uso[f + '>' + o] ??= { fn: Object.create(null), mem: [] }).mem.push(q) }
  return lido = { chave, uso, funcoes };
}
function montar(raiz, op = {}) {
  const M = path.join(raiz, 'docs', 'mapa'), erros = [], avisos = [];
  const bat = JSON.parse(fs.readFileSync(path.join(M, 'dados', 'bateria.json'), 'utf8')), sis = JSON.parse(fs.readFileSync(path.join(M, 'sistemas.json'), 'utf8'));
  const nomes = JSON.parse(fs.readFileSync(path.join(M, 'nomes.json'), 'utf8'));
  const cru = {}, src = {}; for (const f of fs.readdirSync(raiz)) if (f.endsWith('.js') && !f.endsWith('-prior.js')) { cru[f] = fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r/g, ''); src[f] = semComentario(cru[f]) }
  const nos = Object.create(null), arestas = [], global_ = Object.create(null);

  // 1. Sistemas e módulos
  const dono = Object.create(null);
  for (const [k, s] of Object.entries(sis)) { nos['s:' + k] = { t: 'sistema', nome: s.nome, texto: s.texto, apoio: s.apoio || undefined }; for (const f of s.modulos) { if (dono[f]) erros.push('sistemas.json: ' + f + ' está em dois sistemas'); dono[f] = k; if (!src[f]) avisos.push('sistemas.json: ' + f + ' não existe no código') } }
  for (const f in src) if (!dono[f]) { nos['s:novos'] ??= { t: 'sistema', nome: 'Ainda sem sistema', texto: 'Módulos novos que ninguém colocou em docs/mapa/sistemas.json.' }; dono[f] = 'novos'; avisos.push(f + ' ainda não está em sistemas.json') }
  for (const f in src) {
    const cab = limpo((cru[f].match(/^\s*\/\*([\s\S]*?)\*\//) || cru[f].match(/^\s*\/\/(.*)/) || [])[1] || '').replace(new RegExp('^' + f.replace('.', '\\.') + '\\s*[—-]\\s*', 'i'), '');
    const curto = (cab.match(/^[^.:(;]{4,60}(?=[.:(;])/) || [])[0];
    nos['m:' + f] = { t: 'modulo', nome: nomes[f] || (curto && curto.length < 46 && !/^[#\d]|SPEC|Issue|(RE|MO|R\d)-/.test(curto) ? curto.trim() : f.replace('.js', '').replace(/-/g, ' ')), arq: f, pai: 's:' + dono[f], texto: cab.slice(0, 700), linhas: cru[f].split('\n').length, chaves: bat.chaves[f], cont: bat.contadores[f] };
    for (const m of src[f].matchAll(/^(?:const|let|function|class) ([A-Z]\w*)/gm)) global_[m[1]] ??= f;
  }

  // 2. Itens medidos
  for (const x of bat.itens) {
    const S = SEC[x.sec]; if (!S) { avisos.push('seção nova no inventário: ' + x.sec); continue }
    let arqs = (x.arq || []).filter(f => src[f]);
    if (!arqs.length) arqs = [S[0] === 'construir' ? CONSTR[x.k] || 'works.js' : S[2] || ['claims.js', 'conduct.js', 'social.js'].find(f => new RegExp('(^|[\\s{,])[\'"]?' + x.k + '[\'"]?\\s*:\\s*[{\'"(]').test(src[f])) || 'conduct.js'];
    if (arqs.length > 1 && arqs[0] === 'economy.js') arqs = [...arqs.slice(1), 'economy.js'];
    const id = S[0] + ':' + x.k; nos[id] = { t: 'item', sec: S[0], nome: nomes[id] || (x.n && x.n.length < 60 ? x.n : x.k), chave: x.k, texto: x.n || '', pai: 'm:' + arqs[0], outros: arqs.slice(1).map(f => 'm:' + f), e: S[0] === 'fato' ? 'vocabulário' : x.e, cen: x.cen, num: x.num, max: x.max, p: S[0] === 'fato' ? undefined : x.p, tempo: S[0] === 'acao' ? bat.tempo[x.k] : undefined };
  }
  for (const x of bat.itens) {
    const s = SEC[x.sec]?.[0]; let m;
    if (s === 'norma' && (m = /espelho: `(\w+)`/.exec(x.n)) && nos['norma:' + m[1]] && x.k < m[1]) arestas.push({ de: 'norma:' + x.k, para: 'norma:' + m[1], tipo: 'espelho', via: 'obrigação contrária', origem: 'código' });
    if (s === 'obra' && (m = /exige (\w+)/.exec(x.n)) && nos['obra:' + m[1]]) arestas.push({ de: 'obra:' + m[1], para: 'obra:' + x.k, tipo: 'exige', via: 'uma obra pede a anterior', origem: 'código' });
  }

  // 3. Ligações do código: chamadas (A usa a função de B) e memória (só B escreve o campo, A lê)
  const { uso, funcoes } = ligacoesDoCodigo(cru, src, global_, dono);
  for (const k in uso) { const [a, b] = k.split('>'), E = uso[k], fn = Object.entries(E.fn).sort((x, y) => y[1] - x[1]); arestas.push({ de: 'm:' + a, para: 'm:' + b, tipo: 'usa', fn, mem: E.mem.slice(0, 14), origem: 'código', peso: fn.reduce((v, x) => v + x[1], 0) + E.mem.length }) }

  // 4. O que pessoas e IAs escrevem
  const cam = pastaJson(path.join(M, 'caminhos'), erros), lig = pastaJson(path.join(M, 'ligacoes'), erros), cx = pastaJson(path.join(M, 'caixas'), erros), nt = pastaJson(path.join(M, 'notas'), erros);
  for (const [k, c] of Object.entries(cx)) nos['x:' + k] = { t: 'nova', nome: c.nome, texto: c.texto || '', pai: c.dentro, tarefas: c.tarefas, autor: c.autor, e: { existe: 'já existe', parte: 'existe em parte' }[c.estado] || 'a desenvolver', arqMapa: 'caixas/' + k };
  for (const [k, c] of Object.entries(cam)) {
    nos['c:' + k] = { t: 'caminho', nome: c.nome, texto: c.resumo, determinante: c.determinante, dominar: c.se_dominar, sinais: c.sinais, canais: c.canais, arqMapa: 'caminhos/' + k };
    for (const b of c.caixas || []) nos['c:' + k + '/' + b.id] = { t: 'etapa', nome: b.nome, texto: b.texto, pai: 'c:' + k, usa: b.usa || [], falta: b.falta, tarefas: b.tarefas, arqMapa: 'caminhos/' + k };
    for (const l of c.ligacoes || []) { const q = z => z.includes(':') ? z : 'c:' + k + '/' + z; arestas.push({ ...l, de: q(l.de), para: q(l.para), origem: 'caminho', arqMapa: 'caminhos/' + k }) }
  }
  for (const [k, l] of Object.entries(lig)) arestas.push({ ...l, id: 'l:' + k, origem: 'mapa', arqMapa: 'ligacoes/' + k });
  // Toda ligação tem um nome estável, para que outra caixa ou ligação possa sair dela.
  for (const l of arestas) l.id ??= l.tipo === 'usa' ? 'u:' + l.de.slice(2) + '>' + l.para.slice(2) : 'k:' + l.de + '>' + l.para;
  const idsL = new Set(arestas.map(l => l.id)), existe = z => !!nos[z] || idsL.has(z);
  for (const l of arestas) if (l.origem !== 'código') { for (const z of [l.de, l.para]) if (!z || !existe(z)) (String(z).startsWith('u:') ? avisos : erros).push(l.arqMapa + ': "' + z + '" não existe'); for (const z of l.passa_por || []) if (!existe(z)) erros.push(l.arqMapa + ': passa_por "' + z + '" não existe') }
  for (const id in nos) { const n = nos[id]; for (const z of [...n.usa || [], ...n.sinais || []]) if (!existe(z)) erros.push(n.arqMapa + ': "' + z + '" não existe'); if (n.t === 'nova' && !['sistema', 'modulo', 'caminho'].includes(nos[n.pai]?.t)) erros.push(n.arqMapa + ': dentro "' + n.pai + '" não existe') }
  for (const [k, x] of Object.entries(nt)) { if (!existe(x.em)) erros.push('notas/' + k + ': "' + x.em + '" não existe'); else { const alvo = nos[x.em] || arestas.find(l => l.id === x.em); (alvo.notas ??= []).push({ ...x, id: k }) } }

  // 5. Issues: ligadas ao módulo que citam
  const I = op.semIssues ? null : op.issues || issues(), iss = {};
  if (I) for (const x of I) {
    const lab = x.labels.map(l => l.name), arqs = [...new Set([...(x.title + ' ' + (x.body || '')).matchAll(/\b([a-z][\w-]*\.js)\b/g)].map(m => m[1]).filter(f => src[f]))];
    const liga = [...(x.body || '').matchAll(/<!-- mapa: (.+?) -->/g)].map(m => m[1].trim());
    if (x.state === 'OPEN' || arqs.length || liga.length) iss[x.number] = { t: x.title, a: x.state === 'OPEN' ? 1 : 0, ia: lab.find(l => l.startsWith('ia:'))?.slice(3), st: lab.find(l => l.startsWith('status:'))?.slice(7), pr: lab.find(l => l.startsWith('prioridade:'))?.slice(11), m: arqs.slice(0, 8), l: liga.length ? liga : undefined, r: x.state === 'OPEN' ? limpo((x.body || '').replace(/[#*`>|_-]{1,}/g, ' ')).slice(0, 260) : undefined };
  }
  return { quando: new Date().toISOString(), repo: REPO, bateria: { quando: bat.quando, partidas: bat.partidas }, secoes: Object.fromEntries(Object.values(SEC).map(s => [s[0], s[1]])), nos, arestas, funcoes, issues: iss, comIssues: !!I, fontes: { caminhos: cam, ligacoes: lig, caixas: cx, notas: nt }, erros, avisos };
}
function pagina(raiz, dados, servidor) {
  const d = __dirname, le = f => fs.readFileSync(path.join(d, f), 'utf8');
  return le('pagina.html').replace('/*CSS*/', () => le('mapa.css')).replace('/*DADOS*/', () => 'window.MAPA=' + JSON.stringify(dados).replace(/</g, '\\u003c') + ';window.SERVIDOR=' + JSON.stringify(servidor || null)).replace('/*JS*/', () => le('mapa.js'));
}
// Uma caixa e suas ligações em texto, para as IAs lerem sem abrir a página.
function verTexto(d, q) {
  const L = [], nomeDe = z => d.nos[z] ? d.nos[z].nome + ' [' + z + ']' : '[' + z + ']';
  let ids = d.nos[q] ? [q] : Object.keys(d.nos).filter(z => (z + ' ' + d.nos[z].nome).toLowerCase().includes(q.toLowerCase()));
  if (ids.length > 1) return ids.length + ' caixas com "' + q + '":\n' + ids.slice(0, 60).map(nomeDe).join('\n');
  if (!ids.length) { const l = d.arestas.find(x => x.id === q); if (!l) return 'Nada com "' + q + '"'; return JSON.stringify(l, null, 2) }
  const id = ids[0], n = d.nos[id]; L.push('# ' + nomeDe(id), n.texto || '');
  if (n.pai) L.push('Dentro de: ' + nomeDe(n.pai)); if (n.determinante) L.push('Se virar determinante: ' + n.determinante, n.dominar || '');
  if (n.e) L.push('Estado: ' + n.e + (n.p ? ' (' + n.p.filter(x => x != null).length + '/' + n.p.length + ' partidas)' : '')); if (n.num) L.push('Medido: ' + JSON.stringify(n.num)); if (n.falta) L.push('Falta: ' + n.falta);
  const f = Object.keys(d.nos).filter(z => d.nos[z].pai === id); if (f.length) L.push('Contém: ' + f.map(z => nomeDe(z) + (d.nos[z].e ? ' ' + d.nos[z].e : '')).join('; ')); if (n.usa?.length) L.push('Usa: ' + n.usa.map(nomeDe).join('; '));
  for (const l of d.arestas) if (l.de === id || l.para === id) L.push((l.de === id ? '→ ' + nomeDe(l.para) : '← ' + nomeDe(l.de)) + ' | ' + l.tipo + (l.estado === 'futura' ? ' (futura)' : '') + ' | ' + (l.via || [...(l.fn || []).slice(0, 5).map(x => x[0]), ...(l.mem || []).slice(0, 4).map(x => 'campo ' + x)].join(', ')) + ' | ' + l.id);
  for (const [k, x] of Object.entries(d.issues)) if (x.a && (x.m.includes(n.arq) || x.l?.includes(id) || n.tarefas?.includes(+k))) L.push('Issue ' + k + ': ' + x.t);
  for (const x of n.notas || []) L.push('Nota (' + (x.autor || '?') + '): ' + x.texto);
  return L.filter(Boolean).join('\n');
}
// Figuras em Mermaid, que o GitHub desenha na própria página do arquivo.
function visao(d) {
  const L = ['<!-- GERADO por ferramentas/mapa/gerar.cjs --visao; não editar à mão. Conflito: gere de novo. -->', '# Visão geral do mapa', '', 'Figura fixa. A versão completa, com zoom, dados e edição, está explicada em [LEIA.md](LEIA.md). Linha tracejada: ligação futura.', '', '## Caminhos e como um vira o outro', '', '```mermaid', 'flowchart LR'];
  const cs = Object.keys(d.nos).filter(z => d.nos[z].t === 'caminho'), q = s => '"' + String(s).replace(/"/g, "'") + '"', raizDe = z => z.split('/')[0], num = {}; cs.forEach((c, i) => { num[c] = 'c' + i; L.push('  c' + i + '[' + q(d.nos[c].nome) + ']') });
  const v = new Set(); for (const l of d.arestas) { const a = raizDe(l.de), b = raizDe(l.para); if (l.origem === 'código' || a === b || !num[a] || !num[b] || v.has(a + b)) continue; v.add(a + b); L.push('  ' + num[a] + (l.estado === 'futura' ? ' -.->' : ' -->') + '|' + q(l.tipo === 'trava' ? 'trava' : l.tipo === 'reforca' ? 'reforça' : 'pode virar') + '| ' + num[b]) }
  L.push('```');
  for (const c of cs) { const n = d.nos[c], et = Object.keys(d.nos).filter(z => d.nos[z].pai === c), m = {}; L.push('', '## ' + n.nome, '', n.texto || '', '', '**Quando:** ' + (n.determinante || ''), '', '```mermaid', 'flowchart LR'); et.forEach((z, i) => { m[z] = 'e' + i; L.push('  e' + i + '[' + q(d.nos[z].nome) + ']') });
    for (const l of d.arestas) if (m[l.de] && m[l.para]) L.push('  ' + m[l.de] + (l.estado === 'futura' ? ' -.->' : ' -->') + '|' + q((l.tipo === 'trava' ? 'trava: ' : '') + (l.via || '')) + '| ' + m[l.para]); L.push('```') }
  return L.join('\n') + '\n';
}
module.exports = { montar, pagina, guardadas, issuesDepois, visao, REPO };
if (require.main === module) {
  const raiz = path.resolve(__dirname, '..', '..'), arg = process.argv.slice(2), so = arg.includes('--conferir');
  const d = montar(raiz, { semIssues: so || arg.includes('--visao') || arg.includes('--sem-issues') });
  const texto = arg.some(a => a.startsWith('--ver='));
  if (!texto) for (const a of d.avisos) console.log('aviso: ' + a); for (const e of d.erros) console.log('ERRO: ' + e);
  if (!texto) console.log(Object.keys(d.nos).length + ' caixas, ' + d.arestas.length + ' ligações, ' + Object.keys(d.issues).length + ' Issues' + (d.comIssues || so ? '' : ' (sem acesso ao gh)') + ', ' + d.erros.length + ' erros');
  const ver = arg.find(a => a.startsWith('--ver='));
  if (ver) { console.log(verTexto(d, ver.slice(6))); return }
  if (arg.includes('--visao')) { fs.writeFileSync(path.join(raiz, 'docs', 'mapa', 'VISAO.md'), visao(d)); console.log('Gerado: docs/mapa/VISAO.md'); return }
  if (!so) { const s = arg.find(a => a.startsWith('--saida='))?.slice(8) || path.join(raiz, 'Mapa.html'); fs.writeFileSync(s, pagina(raiz, d)); console.log('Gerado: ' + s) }
  if (d.erros.length) process.exitCode = 1;
}
