'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { Worker } = require('node:worker_threads');
const batteryService = require('./battery-service');

const PORT = Number(process.env.PORT || 3000);
const PAGE = fs.readFileSync(path.join(__dirname, 'index.html'));
const clients = new Set();
let latest = null;
let failure = null;

let simulation;
let run = 0;
let sequence = 0;
let shuttingDown = false;

function startSimulation() {
  const worker = new Worker(path.join(__dirname, 'simulation-worker.js'), { workerData: { run: ++run } });
  simulation = worker;
  worker.on('message', message => {
    if (simulation !== worker || shuttingDown) return;
    if (message.type === 'snapshot') {
      latest = { ...message.snapshot, sequence: ++sequence };
      failure = null;
      const payload = `event: snapshot\ndata: ${JSON.stringify(latest)}\n\n`;
      for (const client of clients) client.write(payload);
      if (latest.population === 0) {
        console.log(`Simulation ${run} (seed ${latest.seed}) ended in extinction; starting a new world.`);
        simulation = null;
        worker.terminate().then(() => {
          if (!shuttingDown) startSimulation();
        }).catch(error => { failure = error.message; console.error(error) });
      }
    } else if (message.type === 'error') {
      failure = message.message;
      const payload = `event: status\ndata: ${JSON.stringify({ error: 'A simulação encontrou um erro.' })}\n\n`;
      for (const client of clients) client.write(payload);
      console.error('Simulation stopped:', failure);
    }
  });
  worker.on('error', error => {
    if (simulation !== worker || shuttingDown) return;
    failure = error.stack || error.message;
    console.error('Simulation worker failed:', failure);
  });
}

startSimulation();
const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (batteryService.matches(url.pathname)) {
    batteryService.handle(request, response, url).catch(error => {
      if (!response.headersSent) response.writeHead(error.status || 500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      if (!response.writableEnded) response.end(JSON.stringify({ error: error.message || 'Falha no serviço de baterias.' }));
      console.error('Battery service error:', error.stack || error.message);
    });
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end();
    return;
  }

  if (request.url === '/health') {
    const healthy = !failure;
    response.writeHead(healthy ? 200 : 503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify({ healthy, ready: !!latest && healthy, sequence: latest?.sequence ?? 0 }));
    return;
  }

  if (request.url === '/api/state') {
    response.writeHead(latest ? 200 : 503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(latest || { error: 'A simulação está iniciando.' }));
    return;
  }

  if (request.url === '/stream') {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    response.write('retry: 3000\n\n');
    clients.add(response);
    if (latest) response.write(`event: snapshot\ndata: ${JSON.stringify(latest)}\n\n`);
    request.on('close', () => clients.delete(response));
    return;
  }

  if (request.url === '/' || request.url === '/index.html') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : PAGE);
    return;
  }

  response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => console.log(`Live simulation listening on ${PORT}`));

function shutdown() {
  shuttingDown = true;
  batteryService.shutdown();
  Promise.resolve(simulation?.terminate()).finally(() => server.close(() => process.exit(0)));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
