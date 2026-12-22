'use strict';

const vm = require('node:vm');
const { Worker: NodeWorker, parentPort, workerData } = require('node:worker_threads');
const { scriptBundle } = require('./engine-source');

const workerSources = new Map();
let nextUrl = 0;
class SourceBlob { constructor(parts) { this.text = parts.join('') } }
class SourceURL { static createObjectURL(blob) { const id = `battery:${++nextUrl}`; workerSources.set(id, blob.text); return id } }

class BatteryWorker {
  constructor(id) {
    const source = workerSources.get(id);
    if (!source) throw new Error('Código de worker da bateria ausente.');
    const bootstrap = `
      const {parentPort,workerData}=require('node:worker_threads');
      const vm=require('node:vm');
      const safeConsole={log(){},info(){},warn(){},error(){}};
      const scope={console:safeConsole,setTimeout,clearTimeout,setInterval,clearInterval,Date,Math,Map,Set,WeakMap,WeakSet,Promise,Uint8Array,Float32Array,Float64Array,Int32Array,ArrayBuffer,TextEncoder,TextDecoder};
      scope.self=scope;scope.window=scope;scope.location={href:'http://localhost/',search:'',hash:''};scope.navigator={hardwareConcurrency:1};scope.postMessage=data=>parentPort.postMessage(data);scope.requestAnimationFrame=()=>0;
      vm.createContext(scope);
      vm.runInContext(workerData.source,scope,{timeout:30000});
      parentPort.on('message',data=>{scope.__batteryJob=data;try{vm.runInContext('self.onmessage({data:__batteryJob})',scope,{timeout:600000})}catch(error){parentPort.postMessage({ok:false,erro:String(error&&error.stack||error).slice(0,800)})}});
    `;
    this.worker = new NodeWorker(bootstrap, {
      eval: true,
      workerData: { source },
      resourceLimits: { maxOldGenerationSizeMb: 72, maxYoungGenerationSizeMb: 24, stackSizeMb: 4 }
    });
    this.worker.on('message', data => this.onmessage?.({ data }));
    this.worker.on('error', error => this.onerror?.({ message: error.message, preventDefault() {} }));
  }
  postMessage(data) { this.worker.postMessage(data) }
  terminate() { return this.worker.terminate() }
}

const sandbox = {
  console: { log() {}, info() {}, warn() {}, error() {} },
  navigator: { hardwareConcurrency: 1 },
  document: { scripts: [{ textContent: scriptBundle() }] },
  localStorage: { getItem() { return null }, setItem() {}, removeItem() {} },
  Blob: SourceBlob,
  URL: SourceURL,
  Worker: BatteryWorker
};
vm.createContext(sandbox);
vm.runInContext(`${require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'bateria.js'), 'utf8')}\nglobalThis.__battery=Bateria;`, sandbox, { timeout: 30000 });

const sendProgress = () => parentPort.postMessage({ type: 'progress', status: sandbox.__battery.estado });
const timer = setInterval(sendProgress, 1000);
parentPort.postMessage({ type: 'started' });
sandbox.__battery.rodar({ ...workerData.op, workers: Math.min(2, Number(workerData.op.workers) || 1) })
  .then(results => {
    clearInterval(timer);
    parentPort.postMessage({ type: 'complete', results, status: sandbox.__battery.estado });
  })
  .catch(error => {
    clearInterval(timer);
    parentPort.postMessage({ type: 'failure', error: String(error?.stack || error).slice(0, 2000), status: sandbox.__battery.estado });
  });
