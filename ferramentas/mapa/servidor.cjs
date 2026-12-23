/* Mapa interativo com edição (docs/mapa/LEIA.md).   node ferramentas/mapa/servidor.cjs [--porta=8791] [--aqui]
   Só atende este computador (127.0.0.1). O que se edita na página vira arquivo .json em docs/mapa.
   A pasta principal fica em main e não se edita: lá, o servidor usa a cópia própria %USERPROFILE%\SimuladorIAs\mapa\edicao (branch ia/mapa/edicao).
   Num worktree de tarefa, grava nele mesmo. "Enviar" faz commit, push e abre o Pull Request; ninguém mescla por aqui. */
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { execFileSync } = require('node:child_process');
const arg = process.argv.slice(2), PORTA = +(arg.find(a => a.startsWith('--porta='))?.slice(8) || process.env.PORT || 8791);
const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tenta = f => { try { return f() } catch (e) { return null } };
let raiz = path.resolve(__dirname, '..', '..');
if (!arg.includes('--aqui') && ['main', 'master'].includes(git(raiz, 'branch', '--show-current'))) {
  const w = path.join(process.env.SIMULADOR_IAS || path.join(os.homedir(), 'SimuladorIAs'), 'mapa', 'edicao');
  tenta(() => git(raiz, 'fetch', '-q', 'origin'));
  if (!fs.existsSync(w)) { fs.mkdirSync(path.dirname(w), { recursive: true }); if (tenta(() => git(raiz, 'rev-parse', '--verify', 'refs/heads/ia/mapa/edicao'))) git(raiz, 'worktree', 'add', w, 'ia/mapa/edicao'); else git(raiz, 'worktree', 'add', '--no-track', '-b', 'ia/mapa/edicao', w, 'origin/main') }
  if (!git(w, 'status', '--porcelain') && tenta(() => git(w, 'merge', '--no-edit', 'origin/main')) == null) { tenta(() => git(w, 'merge', '--abort')); console.log('aviso: a cópia de edição não recebeu o main mais novo; resolva em ' + w) }
  raiz = w;
}
const { montar, pagina, guardadas, issuesDepois } = require('./gerar.cjs'), MAPA = path.join(raiz, 'docs', 'mapa'), PASTAS = ['caminhos', 'ligacoes', 'caixas', 'notas'];
let iss = guardadas(Infinity), quando = 0, buscando = false;
const atualiza = () => { if (buscando || Date.now() - quando < 300000) return; buscando = true; issuesDepois(o => { buscando = false; quando = Date.now(); if (o) iss = o; console.log(o ? 'Issues atualizadas: ' + o.length : 'aviso: GitHub não respondeu; uso a última cópia das Issues') }) };
const info = () => ({ pasta: raiz, branch: tenta(() => git(raiz, 'branch', '--show-current')), mudou: tenta(() => git(raiz, 'status', '--porcelain', '-uall', '--', 'docs/mapa').split('\n').filter(Boolean).length) || 0 });
const dados = () => { atualiza(); return montar(raiz, iss ? { issues: iss } : { semIssues: true }) };
const HOSTS = new Set(['127.0.0.1:' + PORTA, 'localhost:' + PORTA]);
function gravar(x) {
  if (!PASTAS.includes(x.pasta) || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(x.nome || '')) throw Error('Nome de arquivo inválido');
  const f = path.join(MAPA, x.pasta, x.nome + '.json'), antes = fs.existsSync(f) ? fs.readFileSync(f) : null;
  if (x.novo && antes) throw Error('Já existe ' + x.pasta + '/' + x.nome);
  if (x.apagar) { if (x.pasta === 'caminhos') throw Error('Caminho inteiro não se apaga por aqui'); if (antes) fs.unlinkSync(f) }
  else { if (!x.dado || typeof x.dado !== 'object' || Array.isArray(x.dado)) throw Error('Conteúdo inválido'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(x.dado, null, 2) + '\n') }
  const d = dados(); // não deixa referência quebrada no disco
  if (d.erros.length) { if (antes) fs.writeFileSync(f, antes); else if (!x.apagar) fs.unlinkSync(f); throw Error((x.apagar ? 'Não apaguei, outra parte do mapa usa isto: ' : 'Não gravei: ') + d.erros.join('; ')) }
  return d;
}
function enviar(titulo) {
  const b = git(raiz, 'branch', '--show-current'); if (!b.startsWith('ia/')) throw Error('Fora de uma branch de tarefa (' + b + ')');
  titulo = String(titulo || '').replace(/\s+/g, ' ').trim().slice(0, 100) || 'mapa: novas ligações';
  git(raiz, 'add', '--', 'docs/mapa'); if (git(raiz, 'diff', '--cached', '--name-only', '--', 'docs/mapa')) git(raiz, 'commit', '-m', titulo, '--', 'docs/mapa');
  git(raiz, 'push', '-u', 'origin', 'HEAD:refs/heads/' + b);
  const gh = (...a) => execFileSync('gh', a, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const ha = JSON.parse(gh('pr', 'list', '--head', b, '--state', 'open', '--json', 'url')); if (ha.length) return ha[0].url;
  return gh('pr', 'create', '--base', 'main', '--head', b, '--title', titulo, '--body', 'Edição do mapa feita na página (docs/mapa).').split('\n').pop();
}
http.createServer((q, r) => {
  const sai = (c, t, tipo = 'application/json') => { r.writeHead(c, { 'content-type': tipo + '; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY' }); r.end(typeof t === 'string' ? t : JSON.stringify(t)) };
  if (!HOSTS.has(q.headers.host)) return sai(403, { erro: 'Endereço recusado' }); // outro site não fala com este servidor
  if (q.method === 'GET' && q.url === '/') { try { return sai(200, pagina(raiz, dados(), info()), 'text/html') } catch (e) { return sai(500, 'Erro ao montar o mapa: ' + e.message, 'text/plain') } }
  if (q.method !== 'POST') return sai(404, { erro: 'Não existe' });
  if (!HOSTS.has(String(q.headers.origin || '').replace('http://', '')) || !String(q.headers['content-type']).startsWith('application/json')) return sai(403, { erro: 'Origem recusada' });
  q.setEncoding('utf8'); let t = ''; q.on('data', c => { t += c; if (t.length > 2e6) q.destroy() }); q.on('end', () => {
    try { const x = JSON.parse(t || '{}'); if (q.url === '/gravar') { const d = gravar(x); return sai(200, { dados: d, servidor: info() }) } if (q.url === '/enviar') return sai(200, { url: enviar(x.titulo), servidor: info() }); sai(404, { erro: 'Não existe' }) }
    catch (e) { sai(400, { erro: String(e.stderr || e.message).slice(0, 600) }) }
  });
}).listen(PORTA, '127.0.0.1', () => { atualiza(); console.log('Mapa em http://localhost:' + PORTA + '\nEditando em ' + raiz); if (arg.includes('--abrir')) tenta(() => execFileSync('cmd', ['/c', 'start', '', 'http://localhost:' + PORTA])) });
