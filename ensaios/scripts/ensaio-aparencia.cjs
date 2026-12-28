// AN-5 (#668): papéis lidos do estado, no máximo dois sinais, somem com o papel e nada é escrito. Uso: node ensaios/scripts/ensaio-aparencia.cjs
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({console,Math,WeakMap,Map,Set,Object});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../../aparencia.js'),'utf8')+';globalThis.A=Aparencia',ctx);const A=ctx.A;
const g={id:0,name:'G',leader:1,members:[1,2,3],gov:{terra:{mode:'conselho',holders:[2]}}},st={id:0,name:'E',ruler:1,enforcers:[3]};
const s={frame:1,groups:[g],states:[st],armies:{list:[{cmd:1,men:new Set([1,3])}]},temples:[{officiant:4}],arch:{houses:[{keeper:5}]}};
const p=i=>({id:i,group:0}),nomes=a=>Array.from(A.papeis(s,a),x=>x.papel),antes=JSON.stringify([g,st,s.temples,s.arch]);
assert.deepEqual(nomes(p(1)),['governante','comandante','lider','combatente']);
assert.deepEqual([...A.sinais(A.papeis(s,p(1)))],['governante','comandante']);
assert.deepEqual(nomes(p(2)),['conselheiro']);assert.deepEqual(nomes(p(3)),['guarda','combatente']);
assert.deepEqual(nomes(p(4)),['oficiante']);assert.deepEqual(nomes(p(5)),['escriba']);assert.deepEqual(nomes(p(6)),[]);
const v={...p(6),guarding:{},task:{kind:'guard',phase:'work'}};assert.deepEqual(nomes(v),['vigia']);
assert.deepEqual(nomes({...p(6),service:{kind:'cativeiro'}}),['cativo']);assert.deepEqual(nomes({...p(6),service:{kind:'aberto'}}),[]);
const cv=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,x)=>(o[k]=x,true)});
const um=p(1),chaves=JSON.stringify(um);A.fundo(cv(),s,um,0,0,1,1,()=>null);A.desenhar(cv(),s,um,0,0,1,1,0,()=>null);assert.equal(JSON.stringify(um),chaves);
assert.equal(JSON.stringify([g,st,s.temples,s.arch]),antes);
s.frame=2;st.ruler=2;s.armies.list[0].over=true;assert.deepEqual(nomes(p(1)),['lider']);assert.ok(nomes(p(2)).includes('governante'));
console.log('ensaio-aparencia: OK');
