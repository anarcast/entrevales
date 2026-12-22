/* Cenários curtos: montam em t0 o que uma partida natural leva 30 a 60 min para acumular e passam o censo por cima.
   Uso, da raiz: node ensaios/scripts/cenarios-mecanicas.cjs <cenário|lista> <semente> <pasta de saída> [cfgJSON] [trocasJSON]
   Tudo o que entra em estoque vai para s.acc.produced (o erro contábil tem de ficar abaixo de 1e-8).
   Um cenário prova que o caminho FUNCIONA; não prova que ele surge sozinho (isso é papel das partidas naturais). */
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process');
// Funções coladas dentro de "preparar" (rodam no motor, com s e Motor à vista).
const BASE = `
const ad=()=>s.agents.filter(a=>a.adult&&!a.dead),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dar=(a,o)=>{for(const k in o){const c=a.cave?.stock??a.stock;c[k]=(c[k]||0)+o[k];s.acc.produced[k]=(s.acc.produced[k]||0)+o[k]}};
// Junta os adultos em n grupos pelos abrigos mais próximos de n centros.
const grupos=(n,igual)=>{const L=ad(),cs=[L[0]];while(cs.length<n){let b=null,bd=-1;for(const a of L){const d=Math.min(...cs.map(c=>D(a.cave,c.cave)));if(d>bd&&d<900){bd=d;b=a}}if(!b)break;cs.push(b)}
  s.groups.length=0;for(const a of s.agents)a.group=-1;const out=[];
  // igual: mesmo número de adultos por grupo, cada um no centro mais perto que ainda tem vaga (a guerra e o comércio pedem lados comparáveis).
  const de=new Map();if(igual){const vaga=cs.map(()=>Math.ceil(L.length/cs.length)),P=L.flatMap(a=>cs.map((c,i)=>[a,i,D(a.cave,c.cave)])).sort((x,y)=>x[2]-y[2]);for(const [a,i] of P)if(!de.has(a)&&vaga[i]>0){de.set(a,cs[i]);vaga[i]--}}
  for(const c of cs){const m=L.filter(a=>(igual?de.get(a):cs.reduce((p,q)=>D(a.cave,q.cave)<D(a.cave,p.cave)?q:p))===c);if(m.length<3)continue;const id=s.groupSerial++;
    const g={id,name:'Grupo '+id,members:m.map(a=>a.id),leader:m[0].id,initial:true,born:0,cul:m[0].cul.slice()};s.groups.push(g);if(s.groupNames)s.groupNames[id]=g.name;for(const a of m){a.group=id;a.ident=.7}out.push(g)}
  for(const g of out)for(const i of g.members)for(const j of g.members)if(i!==j)s.all[i].ties.set(j,Math.max(.5,s.all[i].ties.get(j)||0));return out};
const fundo=(g,o)=>{const m=g.members.map(i=>s.all[i]),x=m.reduce((v,a)=>v+a.cave.x,0)/m.length,y=m.reduce((v,a)=>v+a.cave.y,0)/m.length,p=s.world.dry(x,y)?{x,y}:{x:m[0].cave.x+30,y:m[0].cave.y+30};
  const f=s.world.addFund(p.x,p.y);Motor.Oficios?.initFund?.(s,f);f.built=true;f.group=g.id;f.founder=m[0].id;f.level=2;for(const a of m){f.builders.set(a.id,1);a.fund=f.id;a.buildAt=0}Motor.Social.founded(s,f);
  for(const k in o||{}){f.stock[k]=(f.stock[k]||0)+o[k];s.acc.produced[k]=(s.acc.produced[k]||0)+o[k]}return f};
const letrados=()=>{for(const a of ad()){a.langSkill=5;a.writing_system=true}};
const ideias=()=>{for(const a of ad())for(const k in Motor.Works.DESIGNS)a.designs.add(k)};
// ---- peças da bateria única (#543) ----
const no=(o,k,q)=>{o.stock[k]=(o.stock[k]||0)+q;s.acc.produced[k]=(s.acc.produced[k]||0)+q};
const seco=(x,y)=>{for(let r=0;r<400;r+=20)for(let t=0;t<6.28;t+=.7){const p={x:x+r*Math.cos(t),y:y+r*Math.sin(t)};if(s.world.dry(p.x,p.y)&&s.world.bank(p.x,p.y)>=30)return p}return {x,y}};
const gente=g=>g.members.map(i=>s.all[i]),meio=L=>({x:L.reduce((v,a)=>v+a.x,0)/L.length,y:L.reduce((v,a)=>v+a.y,0)/L.length});
const obra=(tipo,p,o)=>{const w={id:s.workSerial++,uid:'W'+s.workSerial,kind:'work',type:tipo,x:Math.round(p.x),y:Math.round(p.y),done:true,prog:{h:Motor.Works.DESIGNS[tipo].h},paid:{},level:0,hm:1,builders:new Map(),born:s.frame,style:0,orn:0,...o};s.works.push(w);s.register(w);return w};
const casaT=(a,p)=>{const B=s.arch,h={id:B.serial++,uid:'T'+B.serial,kind:'tablets',x:Math.round(p.x),y:Math.round(p.y),keeper:a.id,group:a.group>=0?a.group:null,tablets:0,regs:0,audits:0,nets:0,born:s.frame};s.register(h);B.houses.push(h);a.admin=h.id;no(a,'a',6);return h};
const pacto=(a,b,ta,tb,kind)=>{const p=Motor.Social.imposePact(s,{id:a.group,leader:a.id},{id:b.group,leader:b.id},ta,tb,kind,60);if(p){p.group=false;p.imposed=false;p.ga=p.gb=null}return p};
const bicho=(sp,x,y)=>{const n=Motor.Nature.makeAnimal(s.world.animals.length,sp,x,y);s.world.animals.push(n);s.register(n);return n};
const fogo=(a,x,y,comb)=>{const h={id:s.hearthSerial++,uid:'H'+s.hearthSerial,kind:'hearth',type:'stone',x:Math.round(x),y:Math.round(y),fuel:comb,lit:true,owner:a.id,fund:null,born:s.frame,users:new Map([[a.id,s.frame]]),fed:0,dead:false,group:a.group>=0?a.group:null};s.hearths.push(h);s.register(h);return h};
const deve=(L,q,r)=>{for(const a of L)if(a!==r)(a.defer.partilha??=new Map()).set(r.id,q)};
const praca=(p,A,B)=>{const P=s.pol,c=s.world.cellOf(p.x,p.y);P.tradeCells.set(c,6);const m=(P.tradePairs??=new Map()).get(c)||new Map(),n=(P.interPairs??=new Map()).get(c)||new Map();for(let i=0;i<4;i++){const a=A[i%A.length],b=B[i%B.length];m.set(Math.min(a.id,b.id)+'/'+Math.max(a.id,b.id),s.frame);if(a.group!==b.group)n.set(Math.min(a.group,b.group)+'/'+Math.max(a.group,b.group),s.frame)}P.tradePairs.set(c,m);if(n.size)P.interPairs.set(c,n);return c};
const moer=()=>Motor.Technic.recipe(s,'moer',['g','s'],null,true);
`;
const C = {
  aldeia: { min: 60, cobre: 'partida longa com oportunidade: 4 grupos com fundo, metade letrada (bloco F de bateria-unica.cjs)',
    faz: 'const G=grupos(4);for(const g of G)fundo(g,{f:10,g:8,w:6,s:6});for(const a of ad()){dar(a,{f:3,g:3,w:3,s:2,a:2});if(a.id%2){a.langSkill=5;a.writing_system=true}}' },
  vila: { min: 12, cobre: 'obras coletivas e domésticas, regimes de fundo, templo, praça, muro, moinho, banquete, retirada e depósito',
    faz: 'ideias();letrados();grupos(3).forEach((g,i)=>fundo(g,i?{f:20,g:20,w:15,s:15}:{f:20,g:1600,w:15,s:15}));for(const a of ad())dar(a,{f:4,g:4,w:6,s:6,a:4,j:3,c:2});' },
  letras: { min: 12, cobre: 'pactos compostos, mandato, sanção, casa de tabuletas, manual, censo, mapa, ideologias de nível 4 e 5',
    faz: 'letrados();const G=grupos(4);fundo(G[0],{f:20});for(const a of ad())dar(a,{f:4,a:4,w:4,g:3});' },
  roca: { min: 14, cobre: 'plantio, colheita, adubo, irrigação, mofo, silo, moagem, pão, vigia da roça',
    faz: "for(const a of ad()){for(const k in s.econ.GOODS)if(0)k;for(const k of ['g','f','y','r'])a.crops.add(k);a.designs.add('silo');dar(a,{g:5,y:2,f:3,hs:1,w:3,s:3})}const r=Motor.Technic.recipe(s,'moer',['g','s'],null,true);if(r)for(const a of ad())Motor.Technic.learn(s,a,r,null,true);" },
  oficina: { min: 12, cobre: 'forja, fundição, peças de metal, forno, celeiro, vaso, couro, tecido, tintura',
    faz: "for(const a of ad()){for(const k in Motor.Technic.DEVICES)a.devKnow?.add(k);a.designs.add('fornalha');dar(a,{f:4,m:2,w:5,s:4,a:6,fe:3,o:2,cv:3,cm:2,pe:2,al:2,tu:1,j:3})}" },
  fome: { min: 12, cobre: 'pedido, furto, saque, reparação, sanção, boicote, revide, migração, guerra por comida',
    faz: 'const G=grupos(3);for(const i of G[0].members)dar(s.all[i],{f:14,m:4,g:8});', choques: [{ em: 1, fn: 'seca' }] },
  guerra: { min: 12, cobre: 'guerra, exército, marcha, fogo de guerra, flechas, trégua, rendição, tributo, imposição',
    faz: "letrados();const G=grupos(2);for(const a of ad())dar(a,{f:5,ls:1,ar:1,ac:1,tc:1,w:4});for(const i of G[0].members)for(const j of G[1].members){s.all[i].ties.set(j,-.8);s.all[j].ties.set(i,-.8);s.all[i].grudge.set(j,.5);s.all[j].grudge.set(i,.5)}s.feuds.set(Motor.Social.key2(G[0].id,G[1].id),4);for(const a of ad()){a.boldness=Math.max(a.boldness,.7);a.victimized=1}" },
  troca: { min: 12, cobre: 'mercado, crédito, marca, custódia, consignação, casa de comércio, comércio entre grupos, especialização',
    faz: "letrados();const G=grupos(3),K=[{g:14,y:4},{p:8,l:5,c:6},{w:10,s:8,ks:1,pe:3}];G.forEach((g,n)=>{fundo(g,{});for(const i of g.members)dar(s.all[i],{f:2,...K[n%3]})});for(const a of ad())a.designs.add('casacomercio');" },
  poder: { min: 12, cobre: 'Estado por contrato, por indivíduo e por coalizão, polícia, imposto, município, motim, queda',
    faz: "letrados();const G=grupos(4);for(const g of G)fundo(g,{f:15,g:15});const R=s.all[G[0].leader];R.status=1;dar(R,{f:20,g:20});for(const a of ad()){a.victimized=1.5;dar(a,{f:4});if(a!==R&&a.defer)for(const d of ['guerra','juizo','partilha'])a.defer[d]?.set(R.id,.6)}" },
  peste: { min: 12, cfg: { disutility: .25 }, cobre: 'doença, remédio (ervas), cura, órfão, herança, fundo em crise (T-2, #521)',
    faz: 'const G=grupos(3);for(const g of G)fundo(g,{f:120,z:6});for(const f of s.world.funds)f.wall=1;s.pol??={};s.pol.recentRaids=6;s.tot??={};s.tot.raidsNear={};for(const f of s.world.funds)s.tot.raidsNear[f.id]=8;const L=ad();for(const a of L){dar(a,{f:4,z:3,w:2});a.debtTo??=new Map();for(const b of L.slice(0,6))if(b!==a)a.debtTo.set(b.id,1.2)}', choques: [{ em: 1, fn: 'peste' }, { em: 2, fn: 'fome' }] },
  ilha: { min: 12, cfg: { bridges: 3, disutility: .25 },cobre: 'barco, cais, sal, coco, tartaruga, viagem entre ilhas (T-2, #521)',
    faz: "ideias();const G=grupos(2);for(const g of G)fundo(g,{f:8});for(const a of ad()){a.designs.add('cais');dar(a,{f:4,w:7,s:4,co:3,sm:3,cn:1,j:3})}for(const p of s.world.bridges)p.integrity=.3;" },
  bicho: { min: 12, cfg: { disutility: .25 }, cobre: 'cavalo, cão, rebanho, pasto, onça, isca, corda, pastorear (T-2, #521)',
    faz: "for(const a of ad())dar(a,{f:4,j:3,m:3,rs:1,w:2,c:2});const G=grupos(2);for(const g of G)fundo(g,{f:8,m:6});ad().slice(0,8).forEach((a,i)=>{const d={uid:'D'+(s.tech.devSerial++),id:s.tech.devSerial,kind:'device',type:'canal',x:Math.round(a.cave.x+20+i*3),y:Math.round(a.cave.y+20),owner:a.id,mat:null,eff:.8,integrity:.12,stock:0,born:s.frame,home:null,dep:null,cell:null,claims:new Map(),guards:new Set(),crew:0};s.tech.devices.push(d);s.register(d)});" },
  trabalho: { min: 15, cobre: 'canal de trabalho (R2-8, #533): um em cada seis adultos com 30 de comida e ferramentas; densidade e produtividade variam por cfg (population, prodS, prodG)',
    faz: "const L=ad();L.filter((_,i)=>i%6===0).forEach(a=>dar(a,{f:30,w:4,a:2}));" },
  cidade: { min: 12, cobre: 'zona, lotação, mofo, incêndio, aluguel: adultos juntos num raio de 90 px, cfg.urbanReal ligado (T-2, #521)',
    faz: "s.cfg.urbanReal=1;ideias();const L=ad(),cx=L.reduce((v,a)=>v+a.x,0)/L.length,cy=L.reduce((v,a)=>v+a.y,0)/L.length;L.forEach((a,i)=>{const r=20+(i%5)*14,t=i*2.4;a.x=cx+r*Math.cos(t);a.y=cy+r*Math.sin(t)});const G=grupos(2);for(const g of G)fundo(g,{f:12,g:8});for(const f of s.world.funds)f.wall=1;for(const a of L)dar(a,{f:4,w:6,s:6,a:3,y:2});" },
  // ---- cenas da bateria única (#543); a montagem de cada uma está na seção 4 de docs/planos/PLANO_BATERIA_UNICA.md ----
  safra: { min: 14, cobre: 'lavoura já plantada, moinho, custo de moer, bicho na roça e seca no minuto 4',
    faz: `const G=grupos(3,1),r=moer(),cel=new Set();for(const a of ad()){for(const k of ['g','f','y','r'])a.crops.add(k);dar(a,{g:8,f:3,w:3,s:3});if(r)Motor.Technic.learn(s,a,r,null,true);
      const L=s.world.cells.filter(c=>c.arable&&!c.crop&&!cel.has(c)&&D(c,a.cave)<420&&s.world.dry(c.x,c.y)).sort((x,y)=>D(x,a.cave)-D(y,a.cave)).slice(0,2);
      for(const c of L){cel.add(c);c.crop={planter:a.id,sown:s.frame,growth:.5,yield:5*(c.fert||1),base:5,kind:'g',good:'g',speed:1,mix:null,fit:0,fitN:0};Motor.Social.claim(s,a,c,1)}}
      G.forEach(g=>fundo(g,{f:8}));const m=gente(G[0]),c=meio(m.map(a=>a.cave));for(const a of m)a.designs.add('moinho');
      if(s.cfg.taxaMoagem!==0){const y=c.y,x=s.world.river(y);let p=null;for(let d=20;d<160&&!p;d+=6)for(const q of [x-d,x+d])if(!p&&s.world.dry(q,y))p={x:q,y};if(p)obra('moinho',p,{owner:m[0].id,group:G[0].id})}
      [...cel].filter((_,i)=>i%8===0).forEach(c=>bicho('javali',c.x+60,c.y+20))`.replace(/\n\s*/g,''), choques: [{ em: 4, fn: 'seca' }] },
  escrita: { min: 20, cobre: 'pactos gravados, manual, técnica que volta depois da morte de quem sabia, fundo acima da capacidade',
    faz: `letrados();const G=grupos(2,1),m=gente(G[0]),F=fundo(G[0],{f:20,g:10}),SC=Motor.Social.C;fundo(G[1],{f:10});for(const a of ad()){dar(a,{f:5,g:4,a:5,w:4,s:3});if(D(a.cave,F)<500)a.fund=F.id}
      const h=casaT(m[0],seco(F.x+60,F.y+30));for(let i=1;i+1<m.length&&i<11;i+=2)pacto(m[i],m[i+1],[SC('aid',.12,{res:'food'})],[SC('peace',0)],'aid');
      const r=moer(),q=m[1];if(r){for(const a of s.agents)a.tech?.delete?.(r.id);Motor.Technic.learn(s,q,r,null,true);(h.manuals??=[]).push({recipe:r.id,author:q.id,born:s.frame,until:s.frame+10000});s.cenaSabe=q.id}`.replace(/\n\s*/g,''),
    choques: [{ em: 8, fn: "s=>{const a=s.all[s.cenaSabe];if(a&&!a.dead)Motor.Life.die(s,a,'velhice')}" }] },
  mercador: { min: 24, cobre: 'dois mercados, marca, custódia, consignação; no minuto 12 morre quem mais trocou',
    faz: `letrados();const G=grupos(3,1),K=[{g:14,y:4},{p:8,l:5,c:6},{w:10,s:8,ks:1,pe:3}];G.forEach((g,n)=>{fundo(g,{});for(const a of gente(g))dar(a,{f:3,...K[n%3]})});for(const a of ad())a.designs.add('casacomercio');
      const A=gente(G[0]),B=gente(G[1]||G[0]),Z=gente(G[2]||G[0]),p=seco(...Object.values(meio([...A,...B]))),q=seco(...Object.values(meio([...B,...Z])));casaT(A[0],p);casaT(Z[0],q);praca(p,A,B);praca(q,Z,B)`.replace(/\n\s*/g,''),
    choques: [{ em: 12, fn: "s=>{const n={};for(const m of s.pol.tradePairs?.values()||[])for(const k of m.keys())for(const i of k.split('/'))n[i]=(n[i]||0)+1;const L=Object.keys(n).filter(i=>s.all[i]&&!s.all[i].dead).sort((x,y)=>n[y]-n[x]||x-y);const a=s.all[L[0]];if(a)Motor.Life.die(s,a,'velhice')}" }] },
  fomeestado: { min: 14, cobre: 'fome com Estado num dos grupos pobres e o outro pobre sem Estado',
    faz: 'const G=grupos(3,1);for(const i of G[0].members)dar(s.all[i],{f:14,m:4,g:8});if(G[1]){Motor.Estado.imposed(s,G[1],G[1]);const st=s.est.states.at(-1);if(st)for(const a of gente(G[1]))(a.instBelief??={})["state:"+st.id]={s:.7,trust:.8,last:s.frame,old:0}}', choques: [{ em: 1, fn: 'seca' }] },
  guerrafundo: { min: 15, cobre: 'guerra já declarada; um lado com fundo cheio e Big-Man, o outro sem nada (em rio, invertido)',
    faz: `letrados();const G=grupos(2,1);if(s.cfg.seed==='rio')G.reverse();const A=gente(G[0]),B=gente(G[1]);for(const a of ad())dar(a,{f:3,ls:1,ar:1,ac:1,tc:1,w:4});fundo(G[0],{f:60,g:60,m:10});fundo(G[1],{});
      for(const a of A)for(const b of B){a.ties.set(b.id,-.8);b.ties.set(a.id,-.8);a.grudge.set(b.id,.5);b.grudge.set(a.id,.5)}for(const a of ad()){a.boldness=Math.max(a.boldness,.7);a.victimized=1}
      const R=s.all[G[0].leader];dar(R,{f:20});R.status=1;deve(A,.8,R);s.feuds.set(Motor.Social.key2(G[0].id,G[1].id),4);
      s.pol.wars.push({a:G[0].id,b:G[1].id,since:0,loss:{a:0,b:0},loot:{a:0,b:0},raids:{a:0,b:0}})`.replace(/\n\s*/g,'') },
  noite: { min: 12, cobre: 'comida sem fogo contra comida com fogo e vigia, 12 pessoas num abrigo, ursos perto',
    faz: `s.dayOffset=Math.round(.7*Motor.Life.DAY)-s.frame%Motor.Life.DAY;const L=ad(),A=L[0],B=L.slice(1).sort((x,y)=>D(y.cave,A.cave)-D(x,A.cave)).find(b=>b.cave!==A.cave&&D(b.cave,A.cave)<1200)||L[1];no(A.cave,'m',10);no(B.cave,'m',10);
      fogo(B,B.cave.x+15,B.cave.y+10,40);const v=L.filter(x=>x!==A&&x!==B).sort((x,y)=>D(x,B.cave)-D(y,B.cave))[0];v.x=B.cave.x+12;v.y=B.cave.y;v.queue.push(s.econ.mkTask(v,{kind:'guard',site:B.cave,h:2,t:2,dur:360,dest:{x:B.cave.x+10,y:B.cave.y},claim:false,night:true}));
      const C0=L.filter(x=>x!==A&&x!==B&&x!==v).sort((x,y)=>D(x,A.cave)-D(y,A.cave)).slice(0,12),lar=C0[0].cave;for(const a of C0){a.cave=lar;a.x=lar.x+(a.id%5)*4-8;a.y=lar.y+(a.id%7)*3-9}for(const a of L)no(a,'f',2);
      for(const o of [A.cave,B.cave,lar])bicho('urso',o.x+130,o.y+60)`.replace(/\n\s*/g,'') },
  pesca: { min: 15, cobre: 'uma lagoa isolada com 8 pescadores e covos: o cardume até o mínimo',
    faz: `const L=ad(),d=s.world.deposits.filter(d=>String(d.water||'').startsWith('lagoa')).sort((a,b)=>L.reduce((v,x)=>v+D(x,a)-D(x,b),0))[0];const P=L.sort((x,y)=>D(x,d)-D(y,d)).slice(0,8);const m=seco(d.x,d.y);
      P.forEach((a,i)=>{const p=seco(m.x+(i%4)*12,m.y+Math.floor(i/4)*12);a.x=p.x;a.y=p.y;if(a.cave.camp){a.cave.x=Math.round(p.x);a.cave.y=Math.round(p.y)}(a.devKnow??=new Set()).add('covo');a.stock.f=a.stock.f||0;no(a,'f',1);no(a,'w',2);
      if(i<3){const c={uid:'D'+(s.tech.devSerial++),id:s.tech.devSerial,kind:'device',type:'covo',x:Math.round(d.x),y:Math.round(d.y),owner:a.id,mat:null,eff:1,integrity:1,stock:0,born:s.frame,home:null,dep:d,cell:null,claims:new Map(),guards:new Set(),crew:0};s.tech.devices.push(c);s.register(c);Motor.Social.claim(s,a,c,2)}})`.replace(/\n\s*/g,'') },
  porto: { min: 20, cobre: 'posto neutro entre dois grupos, objetos sagrados, tabuletas com dívida alta (jubileu) e um Big-Man',
    faz: `letrados();const G=grupos(2,1),A=gente(G[0]),B=gente(G[1]),p=seco(...Object.values(meio([...A,...B]))),SC=Motor.Social.C,F=fundo(G[0],{f:25,g:15});fundo(G[1],{f:15});for(const a of A)dar(a,{f:4,g:8,a:3});for(const a of B)dar(a,{f:4,p:5,w:8,a:3});
      obra('casacomercio',p,{keeper:A[1].id,cons:[]});praca(p,A,B);const h=casaT(A[0],seco(F.x+50,F.y+40)),T=[];for(let i=2;i<A.length;i++)T.push([A[i],A[0]]);for(const b of B)if(T.length<8&&D(b.cave,h)<620)T.push([b,A[1]]);
      T.slice(0,8).forEach(([a,b],i,X)=>{const q=pacto(a,b,[SC('give',.15,{res:'food'})],[SC('peace',0)],'share');if(q){q.reg={by:h.id,frame:s.frame,tb:true};h.tablets++;h.regs++;h.tb=(h.tb||0)+1;q.unrepaired=[{side:'a',clause:q.ta[0],agentId:a.id,amount:9/X.length}];q.misses=1}});if(s.reg)s.reg.flights=2;
      const S=s.sacraCirculacao??={objects:[],serial:0,losses:0,portTrades:0,portVolume:0,portRejected:0,registered:0,gifts:0,giftsAcross:0};[[A,G[0]],[B,G[1]]].forEach(([M,g])=>{const o={id:S.serial++,uid:'sacra'+S.serial,kind:'sacra',type:'tool',group:g.id,owner:M[0].id,x:M[0].cave.x,y:M[0].cave.y,born:s.frame,dead:false};S.objects.push(o);s.register(o)});
      const R=s.all[G[0].leader];R.status=1;dar(R,{f:20});deve(A,.8,R)`.replace(/\n\s*/g,'') }
};
module.exports = { C, BASE };
if (require.main === module) {
  const [, , nome = 'lista', semente = 'rio', pasta = '.', over = '{}', trocas = '[]'] = process.argv;
  if (nome === 'lista' || !C[nome]) { for (const k in C) console.log(k.padEnd(9), C[k].min + ' min', C[k].cobre); process.exit(nome === 'lista' ? 0 : 1) }
  const c = C[nome], op ={ preparar: 's=>{' + BASE + c.faz + '}', choques: c.choques || [], trocas: JSON.parse(trocas) };
  const r = spawnSync(process.execPath, [path.join(__dirname, 'censo-mecanicas.cjs'), semente, String(c.min), path.join(pasta, 'cen-' + nome + '-' + semente + '.json'), nome, JSON.stringify({ ...(c.cfg || {}), ...JSON.parse(over) }), JSON.stringify(op)], { cwd: path.resolve(__dirname, '..', '..'), encoding: 'utf8' });
  process.stdout.write(r.stdout || ''); if (r.status) { process.stderr.write((r.stderr || '').slice(0, 1500)); process.exit(r.status) }
}
