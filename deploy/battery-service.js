'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const { Worker } = require('node:worker_threads');

const COOKIE = 'ev_battery_admin';
const MAX_ACTIVE = 20;
const MAX_RUNNING = 2;
const MAX_HISTORY = 50;
const MAX_BODY = 128 * 1024;
const MAX_RESULT = 5 * 1024 * 1024;
const MAX_WALL_MS = 10 * 60 * 1000;
const sessions = new Map();
const loginFailures = new Map();
const jobs = new Map();
const queue = [];
const workers = new Map();
let drainUntil = 0;
const activeJobs = () => [...jobs.values()].filter(x => ['queued', 'running'].includes(x.status)).length;
const RUNNER = path.join(__dirname, 'battery-runner.js');

function json(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(value));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '', size = 0, failed = false;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) { if (!failed) reject(Object.assign(new Error('Corpo maior que 128 KB.'), { status: 413 })); failed = true; return }
      if (failed) return;
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (failed) return;
      try { resolve(body ? JSON.parse(body) : {}) }
      catch { reject(Object.assign(new Error('JSON inválido.'), { status: 400 })) }
    });
    req.on('error', reject);
  });
}

function cookie(req) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === COOKIE) return value.join('=');
  }
  return '';
}

function session(req) {
  const token = cookie(req), item = sessions.get(token);
  if (!item || item.until < Date.now()) { if (token) sessions.delete(token); return false }
  item.until = Date.now() + 8 * 60 * 60 * 1000;
  return true;
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === (req.headers['x-forwarded-host'] || req.headers.host) }
  catch { return false }
}

function plain(value) { return value && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype }
function fail(message) { throw Object.assign(new Error(message), { status: 400 }) }
function shortCode(value, max, name, optional = false) {
  if (value == null && optional) return;
  if (typeof value !== 'string' || value.length > max) fail(`${name} deve ser texto com até ${max} caracteres.`);
}

function validateOp(op) {
  if (!plain(op)) fail('Envie um objeto JSON com a configuração da bateria.');
  const allowed = new Set(['sementes', 'variantes', 'minutos', 'aCada', 'medir', 'preparar', 'workers', 'dotar', 'choques', 'parar', 'estagna', 'popMin', 'zStop']);
  for (const key of Object.keys(op)) if (!allowed.has(key)) fail(`Opção não reconhecida: ${key}.`);
  if (!Array.isArray(op.sementes) || op.sementes.length < 1 || op.sementes.length > 40) fail('sementes precisa ter de 1 a 40 itens.');
  if (op.sementes.some(seed => typeof seed !== 'string' || !seed.length || seed.length > 80)) fail('Cada semente deve ter de 1 a 80 caracteres.');
  if (!plain(op.variantes) || !Object.keys(op.variantes).length || Object.keys(op.variantes).length > 12) fail('variantes precisa ter de 1 a 12 configurações.');
  if (op.sementes.length * Object.keys(op.variantes).length > 60) fail('O produto sementes × variantes não pode passar de 60 partidas.');
  if (!Number.isInteger(op.minutos) || op.minutos < 1 || op.minutos > 15) fail('minutos deve ser inteiro de 1 a 15, conforme o protocolo de testes curtos.');
  if (op.aCada != null && (!Number.isInteger(op.aCada) || op.aCada < 0 || op.aCada > 15)) fail('aCada deve ser inteiro entre 0 e 15.');
  if (op.workers != null && (!Number.isInteger(op.workers) || op.workers < 1 || op.workers > 2)) fail('workers deve ser 1 ou 2 neste serviço.');
  shortCode(op.medir, 4000, 'medir', true); shortCode(op.preparar, 8000, 'preparar', true); shortCode(op.parar, 4000, 'parar', true);
  for (const [name, cfg] of Object.entries(op.variantes)) {
    if (!/^[\wÀ-ÿ -]{1,32}$/.test(name) || !plain(cfg)) fail('Cada variante precisa ter nome curto e objeto de configuração.');
    if (cfg.__trocas != null && (!Array.isArray(cfg.__trocas) || cfg.__trocas.length > 100)) fail(`__trocas da variante ${name} inválido.`);
    if (cfg.__trocas) for (const pair of cfg.__trocas) if (!Array.isArray(pair) || pair.length !== 2 || pair.some(x => typeof x !== 'string' || x.length > 2000)) fail(`Cada __trocas de ${name} deve ser um par de textos curtos.`);
  }
  if (op.dotar != null && (!plain(op.dotar) || Object.values(op.dotar).some(x => !Number.isFinite(x) || x < 0 || x > 100000))) fail('dotar precisa mapear bens a quantidades entre 0 e 100000.');
  if (op.choques != null) {
    if (!Array.isArray(op.choques) || op.choques.length > 15) fail('choques precisa ter até 15 itens.');
    for (const shock of op.choques) if (!plain(shock) || !Number.isInteger(shock.em) || shock.em < 1 || shock.em > op.minutos) fail('Cada choque deve usar em entre 1 e minutos.'); else shortCode(shock.fn, 4000, 'choque.fn');
  }
  if (op.popMin != null && (!Number.isFinite(op.popMin) || op.popMin < 0 || op.popMin > 1)) fail('popMin deve estar entre 0 e 1.');
  if (op.estagna != null) {
    if (!plain(op.estagna)) fail('estagna deve ser um objeto.');
    shortCode(op.estagna.medir, 4000, 'estagna.medir');
    for (const [k, max] of [['janela', 15], ['depois', 15]]) if (op.estagna[k] != null && (!Number.isInteger(op.estagna[k]) || op.estagna[k] < 1 || op.estagna[k] > max)) fail(`estagna.${k} deve ser inteiro entre 1 e ${max}.`);
    if (op.estagna.piso != null && !Number.isFinite(op.estagna.piso)) fail('estagna.piso deve ser número finito.');
  }
  if (op.zStop != null) {
    if (!plain(op.zStop)) fail('zStop deve ser um objeto.');
    if (op.zStop.minimo != null && (!Number.isInteger(op.zStop.minimo) || op.zStop.minimo < 1 || op.zStop.minimo > 10)) fail('zStop.minimo deve ser de 1 a 10.');
    if (op.zStop.minZ != null && (!Number.isFinite(op.zStop.minZ) || op.zStop.minZ <= 0 || op.zStop.minZ > 20)) fail('zStop.minZ deve ser maior que zero e até 20.');
    if (op.zStop.chaves != null && (!Array.isArray(op.zStop.chaves) || op.zStop.chaves.length > 12 || op.zStop.chaves.some(x => typeof x !== 'string' || x.length > 48))) fail('zStop.chaves inválido.');
  }
  if (Buffer.byteLength(JSON.stringify(op)) > MAX_BODY) fail('A configuração da bateria excede 128 KB.');
  return op;
}

function event(job, type, text, extra = {}) {
  job.log.push({ at: new Date().toISOString(), type, text, ...extra });
}

function summary(job) {
  return { id: job.id, status: job.status, createdAt: job.createdAt, startedAt: job.startedAt, finishedAt: job.finishedAt,
    progress: job.progress, error: job.error || null, log: job.log };
}

function prune() {
  const done = [...jobs.values()].filter(job => ['completed', 'failed'].includes(job.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  while (done.length > MAX_HISTORY) jobs.delete(done.shift().id);
}

let running = 0;
function schedule() {
  while (running < MAX_RUNNING && queue.length) {
    const job = jobs.get(queue.shift());
    if (!job || job.status !== 'queued') continue;
    running++; job._counted = true;
    job.status = 'running'; job.startedAt = new Date().toISOString();
    event(job, 'started', 'A bateria começou a executar usando Bateria.rodar.');
    let worker;
    try { worker = new Worker(RUNNER, { workerData: { op: job.op }, resourceLimits: { maxOldGenerationSizeMb: 128, maxYoungGenerationSizeMb: 32, stackSizeMb: 4 } }) }
    catch (error) { job.status = 'failed'; job.error = error.message; finish(job, 'failed', error.message); continue }
    workers.set(job.id, worker);
    const wallTimer = setTimeout(() => {
      worker.terminate();
      job.status = 'failed'; job.error = 'Tempo máximo de execução no serviço (10 min de parede) excedido.';
      finish(job, 'timeout', job.error);
    }, MAX_WALL_MS);
    worker.on('message', message => {
      if (message.type === 'progress') {
        job.progress = { ...message.status };
        return;
      }
      if (message.type === 'started') return;
      if (message.type === 'complete') {
        const result = { op: job.op, results: message.results, status: message.status };
        if (Buffer.byteLength(JSON.stringify(result)) > MAX_RESULT) {
          job.status = 'failed'; job.error = 'Resultado maior que 5 MB; reduza partidas, medições ou frequência de amostragem.';
          return finish(job, 'failed', job.error);
        }
        job.result = result; job.progress = message.status; job.status = 'completed'; finish(job, 'completed', 'A bateria terminou; resultados e amostras estão prontos para download.');
      } else if (message.type === 'failure') {
        job.status = 'failed'; job.error = message.error; job.progress = message.status; finish(job, 'failed', message.error);
      }
    });
    worker.on('error', error => {
      job.status = 'failed'; job.error = error.message; finish(job, 'failed', error.message);
    });
    worker.on('exit', code => {
      clearTimeout(wallTimer); workers.delete(job.id);
      if (job.status === 'running') {
        job.status = 'failed'; job.error = `O executor encerrou com código ${code} sem resultado.`; finish(job, 'failed', job.error);
      }
    });
    job._wallTimer = wallTimer;
  }
}

function finish(job, type, text) {
  if (job.finishedAt) return;
  clearTimeout(job._wallTimer); job.finishedAt = new Date().toISOString(); event(job, type, text);
  if (workers.has(job.id) && job.status !== 'running') workers.get(job.id).terminate();
  if (job._counted) { job._counted = false; running = Math.max(0, running - 1) }
  prune(); schedule();
}

function csv(job) {
  const rows = [], columns = new Set(['semente', 'variante', 'ok', 'motivo', 'tFinal', 'segundos', 'errMax', 'alertaContabil', 'erro']);
  for (const result of job.result?.results || []) for (const sample of result.amostras || []) for (const key of Object.keys(sample)) columns.add(key);
  const keys = [...columns], q = value => { const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value); return `"${text.replaceAll('"', '""')}"` };
  rows.push(['id', ...keys].map(q).join(','));
  for (const result of job.result?.results || []) {
    const samples = result.amostras?.length ? result.amostras : [{}];
    for (const sample of samples) {
      const record = { semente: result.semente, variante: result.variante, ok: result.ok, motivo: result.motivo, tFinal: result.tFinal, segundos: result.segundos, errMax: result.errMax, alertaContabil: result.alertaContabil, erro: result.erro, ...sample };
      rows.push([job.id, ...keys.map(key => record[key])].map(q).join(','));
    }
  }
  return rows.join('\r\n');
}

async function handle(req, res, url) {
  if (url.pathname === '/api/admin/session' && req.method === 'GET') return json(res, 200, { authorized: session(req) });
  if (url.pathname === '/api/admin/session' && req.method === 'POST') {
    if (!sameOrigin(req)) return json(res, 403, { error: 'Origem não permitida.' });
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const record = loginFailures.get(ip) || { count: 0, until: Date.now() + 15 * 60 * 1000 };
    if (record.until < Date.now()) { record.count = 0; record.until = Date.now() + 15 * 60 * 1000 }
    if (record.count >= 8) return json(res, 429, { error: 'Muitas tentativas. Aguarde 15 minutos.' });
    let body;
    try { body = await readBody(req) } catch (error) { return json(res, error.status || 400, { error: error.message }) }
    const expected = process.env.BATTERY_ADMIN_CODE || 'admin';
    const given = typeof body.code === 'string' ? body.code : '';
    const match = crypto.timingSafeEqual(crypto.createHash('sha256').update(given).digest(), crypto.createHash('sha256').update(expected).digest());
    if (!match) {
      record.count++; loginFailures.set(ip, record);
      return json(res, 401, { error: 'Código administrativo inválido.' });
    }
    loginFailures.delete(ip);
    const token = crypto.randomBytes(32).toString('hex'); sessions.set(token, { until: Date.now() + 8 * 60 * 60 * 1000 });
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    return json(res, 200, { authorized: true }, { 'Set-Cookie': `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}` });
  }
  if (url.pathname === '/api/admin/session' && req.method === 'DELETE') {
    if (!sameOrigin(req)) return json(res, 403, { error: 'Origem não permitida.' });
    sessions.delete(cookie(req));
    return json(res, 200, { authorized: false }, { 'Set-Cookie': `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0` });
  }
  if (!session(req)) return json(res, 401, { error: 'Entre com o código administrativo para acessar as baterias.' });
  if (url.pathname === '/api/admin/deploy-drain' && ['POST', 'DELETE'].includes(req.method)) {
    if (!sameOrigin(req)) return json(res, 403, { error: 'Origem não permitida.' });
    if (req.method === 'DELETE') {
      drainUntil = 0;
      return json(res, 200, { draining: false });
    }
    const active = activeJobs();
    if (active) return json(res, 409, { draining: false, active });
    drainUntil = Date.now() + 20 * 60 * 1000;
    return json(res, 200, { draining: true, active: 0 });
  }
  if (url.pathname === '/api/batteries' && req.method === 'GET') return json(res, 200, { limit: MAX_ACTIVE, runningLimit: MAX_RUNNING, active: activeJobs(), jobs: [...jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(summary) });
  if (url.pathname === '/api/batteries' && req.method === 'POST') {
    if (!sameOrigin(req)) return json(res, 403, { error: 'Origem não permitida.' });
    let op;
    try { op = validateOp(await readBody(req)) } catch (error) { return json(res, error.status || 400, { error: error.message }) }
    if (Date.now() < drainUntil) return json(res, 503, { error: 'Atualização da simulação em andamento. Tente enviar a bateria depois do deploy.' });
    const active = activeJobs();
    if (active >= MAX_ACTIVE) return json(res, 429, { error: `Limite de ${MAX_ACTIVE} baterias ativas atingido.` });
    const job = { id: crypto.randomUUID(), status: 'queued', op, createdAt: new Date().toISOString(), startedAt: null, finishedAt: null, progress: null, log: [] };
    event(job, 'queued', 'Bateria validada e colocada na fila.', { partidas: op.sementes.length * Object.keys(op.variantes).length });
    jobs.set(job.id, job); queue.push(job.id); schedule();
    return json(res, 202, summary(job));
  }
  const match = url.pathname.match(/^\/api\/batteries\/([0-9a-f-]+)(?:\/download\.(json|csv))?$/i);
  if (match && req.method === 'GET') {
    const job = jobs.get(match[1]);
    if (!job) return json(res, 404, { error: 'Bateria não encontrada ou histórico removido após reinício do serviço.' });
    if (match[2] === 'json') {
      const data = { ...summary(job), configuration: job.op, result: job.result || null };
      return res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="entrevales-bateria-${job.id}.json"` }).end(JSON.stringify(data));
    }
    if (match[2] === 'csv') return res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="entrevales-bateria-${job.id}.csv"` }).end(csv(job));
    return json(res, 200, { ...summary(job), configuration: job.op, result: job.result || null });
  }
  return json(res, 404, { error: 'Rota de baterias não encontrada.' });
}

function matches(pathname) { return pathname === '/api/admin/session' || pathname === '/api/admin/deploy-drain' || pathname === '/api/batteries' || pathname.startsWith('/api/batteries/') }
function shutdown() { for (const worker of workers.values()) worker.terminate(); sessions.clear() }

module.exports = { handle, matches, shutdown };
